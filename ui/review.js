/* ============================================================
   ui/review.js — DawnUIReview: THE POST-GAME REVIEW (T5a, docs/TUTORIAL.md §7; the Coach's Review, built for the tutorial first).
   After a tutorial game, a Review button on the result: the game's own record (`session.replay()`) is dealt again and replayed
   through `judge.reduce`, and at each real choice the player made (their seat holds the move, no cost is being paid, and more
   than one move is legal) the Coach's call is asked: `DawnSparring.explain(state, 0, {search: true})`, Sharp, the same call the
   tutorial's rail showed. NO NEW RULES, NO JUDGEMENT OF OUR OWN: a choice "differs" when the player's move is not the call's move.
   The review lists the three turns where the two parted most often (a count, not a value: ranking by what a choice cost is T5b),
   each with the first choice that differed, the coach's reason, and BOTH HANDS at that moment (the game is over, so nothing is
   hidden: HIDDEN-HANDS.md's rule is about play). The call itself still reads only what the player could see (`laMask`).
   The asking goes to the AI worker (ui/worker/ai.js, `{t:"explain"}`) so the phone stays responsive; any failure, or no Worker
   (file:// in Chromium), asks on the main thread with a yield between choices.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIReview = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var SEAT = 0;   /* the tutorial's player is seat 0 (a tutorial is local only, never on the wire) */

/* the same move, said two ways: the board omits what the AI spells out (a play from the hand, an attack at the hero) */
function moveKey(a){
  if(!a) return "null";
  var o = {}, k = Object.keys(a).sort();
  k.forEach(function(x){
    if(x === "target" && a[x] === "hero") return;
    if(x === "from" && a[x] === "hand") return;
    o[x] = a[x];
  });
  return JSON.stringify(o);
}
function sameMove(a, b){ return moveKey(a) === moveKey(b); }

/* the record dealt again, and every choice the player made in it: {i, turn, mine (their own turn), state, you} */
function choicesOf(rec, env){
  env = env || root;
  var J = env.DawnJudge, S = env.DawnUISession;
  var g = S.deal({hero: rec.hero, foe: rec.foe, seed: String(rec.seed), first: rec.first === 1 ? 1 : 0, askPitch: rec.askPitch === true, board: rec.board || null}, env).state;
  var out = [];
  for(var i = 0; i < rec.actions.length; i++){
    var x = rec.actions[i];
    if(x.s === SEAT && !J.pendingOf(g) && J.waitingOn(g) === SEAT){
      var m = J.moves(g, SEAT) || [];
      if(m.length > 1) out.push({i: i, turn: g.turn | 0, mine: g.turnPlayer === SEAT, state: g, you: x.a});
    }
    var r = J.reduce(g, x.a, x.s);
    if(r.error) throw new Error("the game could not be replayed (move " + (i + 1) + ")");
    g = r.state;
  }
  return out;
}

/* what a moment shows: both hands by name (the game is over) */
function bothHands(g){
  return [0, 1].map(function(s){ return ((g.sides[s] || {}).hand || []).map(function(c){ return {name: c.name, pitch: c.pitch | 0}; }); });
}

/* the asker: the worker if one starts, else the page (with a yield, so a frame can paint between two searches) */
function pageAsk(env){
  return function(g){ return new Promise(function(ok){ setTimeout(function(){ ok(env.DawnSparring.explain(g, SEAT, {search: true})); }, 0); }); };
}
function rvWorkerAsk(env){
  var W = env.Worker, w = null, id = 0, wait = {}, broken = false, page = pageAsk(env);
  if(typeof W !== "function") return {ask: page, stop: function(){}};
  try { w = new W(env.AI_WORKER_URL || "ui/worker/ai.js"); } catch(e){ return {ask: page, stop: function(){}}; }
  var fail = function(){ broken = true; Object.keys(wait).forEach(function(k){ var f = wait[k]; delete wait[k]; f(null); }); try { w.terminate(); } catch(e){} };
  w.onmessage = function(ev){ var m = ev.data || {}; if(m.t === "error" && m.id == null) return fail(); var f = wait[m.id]; if(!f) return; delete wait[m.id]; f(m.t === "explain" ? m.call : null); };
  w.onerror = fail;
  try { w.postMessage({t: "init", cdn: env.CDN}); } catch(e){ fail(); }
  return {
    ask: function(g){
      if(broken) return page(g);
      return new Promise(function(ok){
        var n = ++id, t = setTimeout(function(){ if(wait[n]){ delete wait[n]; fail(); ok(null); } }, 15000);
        wait[n] = function(call){ clearTimeout(t); ok(call); };
        try { w.postMessage({t: "explain", id: n, state: g, seat: SEAT}); } catch(e){ delete wait[n]; clearTimeout(t); ok(null); }
      }).then(function(call){ return call || page(g); });
    },
    stop: function(){ try { w.terminate(); } catch(e){} }
  };
}

/* THE SCAN: every moment asked in order. -> {done: Promise<{moments, diffs}>, cancel}. `o.ask(state)` -> Promise<call> (a drill
   passes the main thread's); `o.onProgress(n, of)` */
function reviewScan(rec, env, o){
  env = env || root; o = o || {};
  var dead = false, asker = o.ask ? {ask: o.ask, stop: function(){}} : rvWorkerAsk(env);
  var done = new Promise(function(ok, bad){
    var ms;
    try { ms = choicesOf(rec, env); } catch(e){ asker.stop(); return bad(e); }
    var diffs = [], k = 0;
    var next = function(){
      if(dead) return;
      if(o.onProgress) o.onProgress(k, ms.length);
      if(k >= ms.length){ asker.stop(); return ok({moments: ms.length, diffs: diffs}); }
      var m = ms[k++];
      Promise.resolve(asker.ask(m.state)).then(function(call){
        if(call && call.action && !sameMove(call.action, m.you))
          diffs.push({i: m.i, turn: m.turn, mine: m.mine, acts: {you: m.you, coach: call.action}, you: env.DawnSparring.moveLine(m.state, SEAT, m.you) || "Pass",
            coach: call.line || env.DawnSparring.moveLine(m.state, SEAT, call.action), why: call.why || null, hands: bothHands(m.state)});
        next();
      }, function(e){ asker.stop(); bad(e); });
    };
    next();
  });
  return {done: done, cancel: function(){ dead = true; asker.stop(); }};
}

/* THE THREE TURNS where the player and the call parted most often (ties: the earlier turn), shown in the order they were played */
function pickTurns(diffs, n){
  n = n || 3;
  var by = {}, order = [];
  diffs.forEach(function(d){ if(!by[d.turn]){ by[d.turn] = {turn: d.turn, mine: d.mine, first: d, count: 0}; order.push(d.turn); } by[d.turn].count++; });
  return order.map(function(t){ return by[t]; })
    .sort(function(a, b){ return b.count - a.count || a.turn - b.turn; })
    .slice(0, n)
    .sort(function(a, b){ return a.turn - b.turn; });
}

/* ---- the sheet (Preact + htm, as every ui file): opened from the result's Review button ---- */
function RvHand(p){
  var html = root.htmPreact.html;
  return html`<div class="rv-hand" data-b=${"review-hand-" + p.who}><span class="k">${p.label}</span>${p.cards.length
    ? p.cards.map(function(c){ return html`<i data-p=${c.pitch}>${c.name}</i>`; }) : html`<em>no cards</em>`}</div>`;
}
function ReviewSheet(p){
  var P = root.htmPreact, html = P.html, useState = P.useState, useEffect = P.useEffect;
  var st = useState({n: 0, of: 0, res: null, err: null}), s = st[0], set = st[1];
  var Ico = root.DawnUIFlow && root.DawnUIFlow.Ico;
  useEffect(function(){
    var run = reviewScan(p.rec, p.env || root, {onProgress: function(n, of){ set(function(x){ return {n: n, of: of, res: x.res, err: x.err}; }); }});
    run.done.then(function(r){ set({n: r.moments, of: r.moments, res: r, err: null}); }, function(e){ set({n: 0, of: 0, res: null, err: String(e && e.message || e)}); });
    return run.cancel;
  }, []);
  var foe = p.foe || "They";
  var turns = s.res ? pickTurns(s.res.diffs, 3) : [];
  var body;
  if(s.err) body = html`<p class="rv-p" data-b="review-err">The review could not read this game: ${s.err}</p>`;
  else if(!s.res) body = html`<p class="rv-p" data-b="review-busy">Reading your game${s.of ? ": choice " + Math.min(s.n + 1, s.of) + " of " + s.of : ""}…</p>`;
  else if(!turns.length) body = html`<p class="rv-p" data-b="review-none">You made ${s.res.moments} choices, and every one was the Coach's call.</p>`;
  else body = html`<p class="rv-p" data-b="review-lead">You made ${s.res.moments} choices; ${s.res.diffs.length} of them were not the Coach's call. ${turns.length === 1 ? "The turn" : "The " + turns.length + " turns"} where you parted most often:</p>
    ${turns.map(function(t){
      var d = t.first;
      return html`<div class="rv-turn" data-b="review-turn" data-turn=${t.turn}>
        <h3>Turn ${t.turn} <small>${t.mine ? "your turn" : foe + "'s turn"}${t.count > 1 ? " · " + t.count + " choices apart" : ""}</small></h3>
        <div class="rv-line you" data-b="review-you"><span class="k">You</span><b>${d.you}</b></div>
        <div class="rv-line coach" data-b="review-coach"><span class="k">Coach's call</span><b>${d.coach}</b>${d.why ? html`<p>${d.why}</p>` : null}</div>
        <${RvHand} who="you" label="Your hand" cards=${d.hands[0]}/>
        <${RvHand} who="foe" label=${foe + "'s hand"} cards=${d.hands[1]}/>
      </div>`;
    })}`;
  return html`<div class="scrim rvs" onClick=${p.onClose}></div><div class="sheet mn rvs" data-b="review-sheet" role="dialog" aria-label="Review">
    <div class="mh"><h2>Review</h2><span class="chip br">Coach's call</span><button class="ib dk" aria-label="Close" data-tap data-b="review-close" onClick=${p.onClose}>${Ico ? html`<${Ico} n="x"/>` : "×"}</button></div>
    <div class="mb" data-b="review-body">${body}</div></div>`;
}

return {moveKey: moveKey, same: sameMove, moments: choicesOf, hands: bothHands, scan: reviewScan, pick: pickTurns, Sheet: ReviewSheet, SEAT: SEAT};
});
