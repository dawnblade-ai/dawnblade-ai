/* ============================================================
   ui/solo.js — DawnUISolo: A DRAFT AGAINST THE COMPUTER (B8, docs/MULTIPLAYER.md 4.3 "B8 as built"). On demand (ui/lazy.js, group "draft": this file, the draft
   itself, its board and data/matchups.js; no two-phone module comes along).

     Page {seed, was, pace, onDone({heroes, first, was}), onBack}     the whole of it: ui/draft.js `Board` over `chair`'s surface; `onDone` once both choices have been seen
     chair({pool, seed, was, table, rate, rand, env}) -> surface  what the board asks of a table: seat (0: you), draft(), draftSay(x), rules(), link(), and three of its own:
                                                            on(f) · eyes() (the hero the computer is looking at, or null) · dispose()

   THE COMPUTER IS A PLAYER LIKE ANOTHER: it speaks through `reduce`, seals its secret choice before it can see yours, and knows what its seat may know
   (engine/draft.js `draftAct`). It takes a breath before each word, and its eyes rest on a hero that it really weighed before they rest on the one it takes. `rate`: 1 at the standard
   speed, 0 for a drive (nothing is waited for). Every seed is another evening: who wins the flip, what the computer likes (`tasteOf`), what it says.
   No clock: alone, nobody is kept waiting. A practice draft leaves no trace in the record; its words ride with the game that came of it (`ctx.was`), so that the result can offer the same three once more. That game is a game against the computer like any other.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root, require("../engine/draft.js"), require("../engine/rng.js"));
  else root.DawnUISolo = factory(root, root.DawnDraft, root.DawnRNG);
})(typeof self !== "undefined" ? self : this, function(root, DR, RNG){

/* ms: a call; a ban or a pick, from .. to; the secret choice; both choices seen before the page goes on (**CEO**; J544: past 1.5 s a word drags over twelve, at once it is a machine) */
var BREATH = {call: 800, from: 700, to: 1300, choice: 900, seen: 1500};
var NAME = "The computer", ME = 0, FOE = 1;

function chair(o){
  var env = o.env || root, rate = o.rate == null ? 1 : o.rate, r0 = RNG.next(RNG.make(o.seed)), t0 = DR.tasteOf(o.pool, r0.rng), rng = t0.rng, taste = t0.taste;
  var d = DR.newDraft({pool: o.pool, winner: r0.v < .5 ? ME : FOE}), subs = [], look = null, open = [null, null], timers = [], over = false, busy = "";
  /* THE SAME THREE (J550): a draft that was played already, said again word by word up to the secret choice. It may come out of a kept game, so whatever does not hold is another evening instead */
  if(o.was){ var w = DR.newDraft({pool: o.pool, winner: o.was.winner}), all = !!w && [].concat(o.was.log).every(function(e){ var r = DR.reduce(w, DR.word(w, (e || {}).seat, (e || {}).x)); w = r.state; return !r.error; }); if(all && DR.stepOf(w).k === "choice") d = w; }
  var tell = function(){ subs.slice().forEach(function(f){ f(); }); };
  var later = function(ms, f){ timers.push(env.setTimeout(function(){ if(!over) f(); }, Math.round(ms * rate))); };
  var put = function(m){ var r = DR.reduce(d, m); if(r.error) return r.error.why; d = r.state; return null; };
  var roll = function(){ var r = RNG.next(rng); rng = r.rng; return r.v; };
  function next(){
    var st = DR.stepOf(d), at0 = st.k + d.log.length; tell(); if(at0 === busy) return; busy = at0;   /* one answer to a step, however often it is asked for */
    if(st.k === "open"){ later(BREATH.choice / 3, function(){ put(open[FOE]); put(open[ME]); next(); }); return; }
    if(st.k === "done" || DR.waitingOn(d).indexOf(FOE) < 0) return;
    /* what it will say is settled before it looks: its eyes tell what it weighed, never what you do meanwhile */
    var a = DR.draftAct(d, FOE, o.table, rng, taste); rng = a.rng;
    if(st.k === "choice"){ later(BREATH.choice, function(){ var c = DR.chooseFor(FOE, a.x, o.rand); open[FOE] = c.open; put(c.seal); next(); }); return; }
    if(st.k === "call"){ later(BREATH.call, function(){ put(DR.word(d, FOE, a.x)); next(); }); return; }
    var ms = BREATH.from + roll() * (BREATH.to - BREATH.from), e = a.eyes || [], at = e.slice(roll() < .5 ? 0 : -1).slice(0, 1).concat(a.x), one = ms / (at.length + 1);
    at.forEach(function(h, i){ later(one * (i + 1), function(){ look = h; tell(); }); });
    later(ms + one / 2, function(){ look = null; put(DR.word(d, FOE, a.x)); next(); });
  }
  later(0, next);
  return {
    seat: ME, solo: true, draft: function(){ return d; }, eyes: function(){ return look; }, rules: function(){ return {rope: "off"}; }, link: function(){ return "connected"; },
    draftSay: function(x){
      if(over || DR.stepOf(d).k === "open" || DR.waitingOn(d).indexOf(ME) < 0) return "the draft is not waiting for you"; if(DR.legal(d, ME).indexOf(x) < 0) return "not now";
      if(DR.stepOf(d).k === "choice"){ var c = DR.chooseFor(ME, x, o.rand); open[ME] = c.open; put(c.seal); if(DR.stepOf(d).k === "open") next(); else tell(); return null; }
      put(DR.word(d, ME, x)); next(); return null;
    },
    on: function(f){ subs.push(f); return function(){ subs = subs.filter(function(x){ return x !== f; }); }; },
    dispose: function(){ over = true; subs = []; timers.forEach(function(t){ env.clearTimeout(t); }); }
  };
}

function Page(p){
  var P = root.htmPreact, html = P.html, tick = P.useState(0), ref = P.useRef(null), ended = P.useRef(false), S = root.DawnUISession, B = root.DawnUIDraft;
  /* the speed the player gave the computer (Menu, Settings); a drive's ?pace=0 waits for nothing */
  if(!ref.current) ref.current = chair({pool: root.DawnUIFlow.catalog.list().map(function(h){ return h.k; }), seed: p.seed, was: p.was, table: root.DAWN_MATCHUPS, rate: +p.pace === 0 && p.pace != null ? 0 : S ? S.paceNow(root)(null, {t: "play"}) / 2000 : 1, env: root});
  var net = ref.current, d = net.draft(), done = DR.stepOf(d).k === "done";
  P.useEffect(function(){ var off = net.on(function(){ tick[1](function(n){ return n + 1; }); }); return function(){ off(); net.dispose(); }; }, []);
  P.useEffect(function(){ if(!done || ended.current) return; ended.current = true; var t = root.setTimeout(function(){ var e = net.draft(), r = DR.result(e); p.onDone({heroes: r.heroes, first: r.first, was: {winner: e.winner, log: e.log.map(function(x){ return {seat: x.seat, x: x.x}; })}}); }, +p.pace === 0 && p.pace != null ? 0 : BREATH.seen); return function(){ root.clearTimeout(t); }; }, [done]);
  return html`<${B.Board} net=${net} name=${NAME} label="Computer" onBack=${p.onBack}/>`;
}
return {chair: chair, Page: Page, NAME: NAME, BREATH: BREATH};
});
