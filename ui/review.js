/* ============================================================
   ui/review.js — DawnUIReview: THE POST-GAME REVIEW (T5a, docs/TUTORIAL.md §7; the Coach's Review, built for the tutorial first).
   After a tutorial game, a Review button on the result: the game's own record (`session.replay()`) is dealt again and replayed
   through `judge.reduce`, and at each real choice the player made (their seat holds the move, no cost is being paid, and more
   than one move is legal) the Coach's call is asked: `DawnSparring.explain(state, 0, {search: true})`, Sharp, the same call the
   tutorial's rail showed. NO NEW RULES, NO JUDGEMENT OF OUR OWN: a choice "differs" when the player's move is not the call's move.
   T5b: each differing choice is priced by the search's own numbers (`DawnSparring.costOf`: both moves played on the deal the
   call itself saw, the rest by the rules, scored as the search scores), and the review lists the three turns where the player's
   choices cost the most (the count breaks a tie; with no price at all, the count alone), each with its costliest choice, the
   coach's reason, what the call came out ahead by, and BOTH HANDS at that moment (the game is over, so nothing is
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
/* the same move as the board reads it (J86, J87, v8.66): a gear's ability said two ways (the page's "gp"+uid, the AI's bare uid) is one
   move, and two copies of one card in the hand or arsenal (same name, same colour) are one choice: the Review never ranks them apart */
function idKey(g, a){
  var o = {};
  Object.keys(a).forEach(function(k){ o[k] = a[k]; });
  if(o.t === "activate" && /^gp\d+$/.test(String(o.uid))) o.uid = +String(o.uid).slice(2);
  else if(o.uid != null && o.t !== "activate"){
    var sd = (g && g.sides && g.sides[SEAT]) || {}, u = o.uid;
    var inHand = (sd.hand || []).filter(function(x){ return x && x.uid === u; })[0], inArs = sd.arsenal && sd.arsenal.uid === u ? sd.arsenal : null, c = inHand || inArs;
    if(c) o.uid = (inHand ? "hand|" : "arsenal|") + c.name + "|" + (c.pitch | 0);
  }
  return moveKey(o);
}
function sameIn(g, a, b){ return sameMove(a, b) || (!!a && !!b && a.t === b.t && idKey(g, a) === idKey(g, b)); }
/* J89 (v8.66): a pass while the seat may block is "Don't block" (the Coach's own words for it), never a bare "Pass" */
function passWords(env, g, a, line){
  if(!a || a.t !== "pass" || (line && line !== "Pass")) return line;
  var blocking = (env.DawnJudge.moves(g, SEAT) || []).some(function(m){ return m && m.t === "defend"; });
  if(!blocking) return line;
  var S = env.DawnSparring, sd = g.sides[SEAT];
  return S && S.wallOf && sd && S.wallOf(sd) > 0 ? "Don't block any more" : "Don't block";
}

/* the record dealt again, and every choice the player made in it: {i, turn, mine (their own turn), state, you} */
function choicesOf(rec, env){
  env = env || root;
  var J = env.DawnJudge, S = env.DawnUISession;
  var g = S.deal({hero: rec.hero, foe: rec.foe, seed: String(rec.seed), first: rec.first === 1 ? 1 : 0, askPitch: rec.askPitch === true, board: rec.board || null}, env).state;
  var out = [];
  for(var i = 0; i < rec.actions.length; i++){
    var x = rec.actions[i];
    /* J93: a concede ends the game; it is a choice to stop, never a move the Coach prices against its call */
    if(x.s === SEAT && x.a && x.a.t !== "concede" && !J.pendingOf(g) && J.waitingOn(g) === SEAT){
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
  return function(g, you){ return new Promise(function(ok){ setTimeout(function(){ ok(withCost(env, g, env.DawnSparring.explain(g, SEAT, {search: true}), you)); }, 0); }); };
}
/* the call, priced against the player's move (the same reader the worker asks; null where the search has no price) */
function withCost(env, g, call, you){
  if(call && call.cost === undefined && call.action && you && !sameIn(g, call.action, you) && env.DawnSparring.costOf)
    call.cost = env.DawnSparring.costOf(g, SEAT, call.action, you);
  return call;
}
function rvWorkerAsk(env){
  var W = env.Worker, w = null, id = 0, wait = {}, broken = false, page = pageAsk(env);
  if(typeof W !== "function") return {ask: page, stop: function(){}};
  try { w = new W(env.DawnUILazy ? env.DawnUILazy.worker(env) : "ui/worker/ai.js"); } catch(e){ return {ask: page, stop: function(){}}; }
  var fail = function(){ broken = true; Object.keys(wait).forEach(function(k){ var f = wait[k]; delete wait[k]; f(null); }); try { w.terminate(); } catch(e){} };
  w.onmessage = function(ev){ var m = ev.data || {}; if(m.t === "error" && m.id == null) return fail(); var f = wait[m.id]; if(!f) return; delete wait[m.id]; f(m.t === "explain" ? m.call : null); };
  w.onerror = fail;
  try { w.postMessage({t: "init", cdn: env.CDN}); } catch(e){ fail(); }
  return {
    ask: function(g, you){
      if(broken) return page(g, you);
      return new Promise(function(ok){
        var n = ++id, t = setTimeout(function(){ if(wait[n]){ delete wait[n]; fail(); ok(null); } }, 15000);
        wait[n] = function(call){ clearTimeout(t); ok(call); };
        try { w.postMessage({t: "explain", id: n, state: g, seat: SEAT, you: you || null}); } catch(e){ delete wait[n]; clearTimeout(t); ok(null); }
      }).then(function(call){ return call || page(g, you); });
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
      Promise.resolve(asker.ask(m.state, m.you)).then(function(call){
        if(call && call.action && !sameIn(m.state, call.action, m.you)){
          withCost(env, m.state, call, m.you);
          var you = passWords(env, m.state, m.you, env.DawnSparring.moveLine(m.state, SEAT, m.you) || "Pass"),
            coach = passWords(env, m.state, call.action, call.line || env.DawnSparring.moveLine(m.state, SEAT, call.action));
          /* two copies of one card, said alike: name the colour, so the two lines never read the same */
          if(you === coach){ you += colourOf(m.state, m.you); coach += colourOf(m.state, call.action); }
          diffs.push({i: m.i, turn: m.turn, mine: m.mine, acts: {you: m.you, coach: call.action}, you: you,
            coach: coach, why: call.why || null, cost: call.cost || null, hands: bothHands(m.state)});
        }
        next();
      }, function(e){ asker.stop(); bad(e); });
    };
    next();
  });
  return {done: done, cancel: function(){ dead = true; asker.stop(); }};
}

var COLOURS = ["", "red", "yellow", "blue"];
function colourOf(g, a){
  var sd = g.sides[SEAT] || {}, u = a && a.uid;
  var c = u == null ? null : [].concat(sd.hand || [], sd.arsenal ? [sd.arsenal] : []).filter(function(x){ return x && x.uid === u; })[0];
  return c && COLOURS[c.pitch | 0] ? " (" + COLOURS[c.pitch | 0] + ")" : "";
}

/* what a choice cost: the call's lead in the search's score, never below 0 (the search can rate the player's move higher) */
function priceOf(d){ return d && d.cost && d.cost.gap > 0 ? d.cost.gap : 0; }
/* THE THREE TURNS where the player's choices cost the most (the summed price; ties: more choices apart, then the earlier turn),
   each showing its costliest choice (the first on a tie), in the order they were played */
function pickTurns(diffs, n){
  n = n || 3;
  var by = {}, order = [];
  diffs.forEach(function(d){
    if(!by[d.turn]){ by[d.turn] = {turn: d.turn, mine: d.mine, top: d, count: 0, cost: 0}; order.push(d.turn); }
    var t = by[d.turn]; t.count++; t.cost += priceOf(d);
    if(priceOf(d) > priceOf(t.top)) t.top = d;
  });
  return order.map(function(t){ return by[t]; })
    .sort(function(a, b){ return b.cost - a.cost || b.count - a.count || a.turn - b.turn; })
    .slice(0, n)
    .sort(function(a, b){ return a.turn - b.turn; });
}

/* WHAT THE CALL CAME OUT AHEAD BY, in words, from the search's own terms (a = the call minus b = the player's move), or null
   when the call was not ahead. Each term says what it measured: damage dealt and taken, cards held against the opponent's,
   the board; over the search's own horizon (this turn; at a block, through the player's next turn). */
/* THE LEAD SENTENCE, COUNTED IN GRAMMAR (J104: it read "You made 1 choices; 1 of them were not the Coach's call"). */
function leadWords(moments, apart){
  if(!moments) return "No choices were made in this game.";   /* J107: a T1 concede has nothing to review */
  /* J185 (Gemini NEWBIE v8.92): the count of what went right leads, not the count of what did not. */
  var made = "You made " + moments + (moments === 1 ? " choice" : " choices"), hit = moments - apart;
  if(!apart) return made + ", and " + (moments === 1 ? "it was" : "every one was") + " the Coach's call.";
  if(moments === 1) return made + "; it was not the Coach's call.";
  return hit > 0 ? "You matched the Coach on " + hit + " of your " + moments + " choices." : made + "; none of them matched the Coach's call.";
}
function costWords(c){
  if(!c || !(c.gap > 0)) return null;
  var when = c.at === "block" ? "by the end of your next turn" : "by the end of the turn";
  if(c.over === "win") return "By the Coach's reckoning, its call wins the game from here, " + when + ".";
  if(c.over) return "By the Coach's reckoning, your move loses the game from here and its call does not, " + when + ".";
  /* averaged over the deals the price was taken on: whole numbers, "about" before a number only, and a term that rounds to nothing
     is not said. J113 (Gemini NEWBIE, v8.70: "about a stronger board", gains and costs in one list): what the call GAINS first,
     then what it gives up for them ("at the price of"). Signs: dealt, cards and board are good when positive; taken when negative. */
  var d = c.d || {}, good = [], bad = [], n = function(x){ return Math.round(Math.abs(x || 0)); };
  var put = function(ok, w){ (ok ? good : bad).push(w); };
  if(n(d.dealt)) put(d.dealt > 0, "about " + n(d.dealt) + (d.dealt > 0 ? " more" : " less") + " damage dealt");
  if(n(d.taken)) put(d.taken < 0, "about " + n(d.taken) + (d.taken > 0 ? " more" : " less") + " damage taken");
  if(n(d.cards)) put(d.cards > 0, "about " + n(d.cards) + (n(d.cards) === 1 ? " card " : " cards ") + (d.cards > 0 ? "up" : "down") + " on your opponent");
  /* J122 (Gemini REGULAR v8.73): "a stronger board" was said of a line that destroyed Bull's Eye Bracers, won on debuffs.
     The debuffs and the equipment are named, and only what is left of the term is called the board. */
  var rest = (d.board || 0) - (d.made || 0) + (d.spent || 0);
  if(n(d.made)) put(d.made > 0, (d.made > 0 ? "more" : "fewer") + " debuffs on your opponent");
  if(n(d.spent)) put(d.spent < 0, "about " + n(d.spent) + (n(d.spent) === 1 ? " more piece" : " more pieces") + " of your equipment " + (d.spent < 0 ? "kept" : "spent"));
  if(n(rest)) put(rest > 0, rest > 0 ? "a stronger board" : "a weaker board");
  if(!good.length && !bad.length) return null;
  var list = function(xs){ return xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]; };
  var head = "By the Coach's reckoning, its call comes out ahead " + when;
  if(!good.length) return head + ", even with " + list(bad) + ".";
  return head + ": " + list(good) + (bad.length ? ", at the price of " + list(bad) : "") + ".";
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
  useEffect(function(){ var k = function(e){ if(e.key === "Escape"){ e.preventDefault(); p.onClose(); } }; root.addEventListener("keydown", k); return function(){ root.removeEventListener("keydown", k); }; }, []);   /* J74 */
  var foe = p.foe || "They";
  var turns = s.res ? pickTurns(s.res.diffs, 3) : [];
  var body;
  if(s.err) body = html`<p class="rv-p" data-b="review-err">The review could not read this game: ${s.err}</p>`;
  else if(!s.res) body = html`<p class="rv-p" data-b="review-busy">Reading your game${s.of ? ": choice " + Math.min(s.n + 1, s.of) + " of " + s.of : ""}…</p>`;
  else if(!turns.length) body = html`<p class="rv-p" data-b="review-none">${leadWords(s.res.moments, 0)}</p>`;
  else body = html`<p class="rv-p" data-b="review-lead">${leadWords(s.res.moments, s.res.diffs.length)} ${turns.length === 1 ? "The turn" : "The " + turns.length + " turns"} ${turns.some(function(t){ return t.cost > 0; }) ? "where your choices cost the most" : "where you parted most often"}:</p>
    ${turns.map(function(t){
      var d = t.top, cw = costWords(d.cost);
      return html`<div class="rv-turn" data-b="review-turn" data-turn=${t.turn}>
        <h3>Turn ${t.turn} <small>${t.mine ? "your turn" : foe + "'s turn"}${t.count > 1 ? " · " + t.count + " choices apart" : ""}</small></h3>
        <div class="rv-line you" data-b="review-you"><span class="k">You</span><b>${d.you}</b></div>
        <div class="rv-line coach" data-b="review-coach"><span class="k">Coach's call</span><b>${d.coach}</b>${d.why ? html`<p>${d.why}</p>` : null}${cw ? html`<p class="rv-cost" data-b="review-cost">${cw}</p>` : null}</div>
        <${RvHand} who="you" label="Your hand" cards=${d.hands[0]}/>
        <${RvHand} who="foe" label=${foe + "'s hand"} cards=${d.hands[1]}/>
      </div>`;
    })}`;
  return html`<div class="scrim rvs" onClick=${p.onClose}></div><div class="sheet mn rvs" data-b="review-sheet" role="dialog" aria-label="Review">
    <div class="mh"><h2>Review</h2><span class="chip br">Coach's call</span><button class="ib dk" aria-label="Close" data-tap data-b="review-close" onClick=${p.onClose}>${Ico ? html`<${Ico} n="x"/>` : "×"}</button></div>
    <div class="mb" data-b="review-body">${body}</div></div>`;
}

return {moveKey: moveKey, same: sameMove, sameIn: sameIn, passWords: passWords, moments: choicesOf, hands: bothHands, scan: reviewScan, pick: pickTurns, costWords: costWords, leadWords: leadWords, Sheet: ReviewSheet, SEAT: SEAT};
});
