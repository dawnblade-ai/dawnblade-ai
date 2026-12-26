/* ============================================================
   CRESCENDO — ui/again.js  ·  DawnUIAgain: TRY IT AGAIN (W4, v9.19). From the Review, one tap sits the player back down at a choice they
   made, with the same cards against the same foe, to play it the other way.

   IT IS NOT A GAME. Nothing about it is recorded: it carries ctx {kind: "again"}, `gameOf` (ui/circuit-play.js) answers null for it, and its
   session (`apart`, ui/session.js) has no save slot to write or to clear. The first game's own result and Review are laid out again on the way back.
   NO RULE AND NO JUDGEMENT OF ITS OWN: the seat is the record cut short (`cut`), dealt again and replayed through `judge.reduce`; the foe answers
   by its own policy; the deck lies in the same order, because the seed is the same. What this file adds is the comparison, read off two states.

     cut(rec, i)            the record as it stood when choice `i` was to be made
     untilOf(d)             the turn the Coach's price runs to: this one, or (at the foe's) through your own next (`DawnSparring.costOf`)
     markOf(g) · firstMark(rec, until, env)    what stood there: the life of both, or the game over by then
     track(d, seat)         what the player did this time, and the moment both tries can be laid side by side; a payment taken back is no choice
     changed(a, b, foe) · ending(end, foe)     the two outcomes, in words
     Both(props) · kit(...) · asCall(d)        the sheet · the result's plate and buttons · "Last time", where the Coach would speak
   Loaded with the Review (ui/lazy.js, group "review"): a page that never opens one never downloads it.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIAgain = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var SEAT = 0;
var RV = function(env){ return (env || root).DawnUIReview || root.DawnUIReview; };

function cut(rec, i){ return Object.assign({}, rec, {actions: rec.actions.slice(0, i)}); }
function untilOf(d){ return d.mine ? d.turn : d.turn + 1; }
function markOf(g){ return {turn: g.turn | 0, life: [g.sides[SEAT].hp | 0, g.sides[1 - SEAT].hp | 0], over: g.over || null}; }
/* where the first try stood once turn `until` was done, or how it had ended by then; null for a record the rules refuse */
function firstMark(rec, until, env){
  env = env || root;
  try {
    var g = RV(env).dealt(rec, env);
    for(var i = 0; i < rec.actions.length && !g.over && (g.turn | 0) <= until; i++){
      var r = env.DawnJudge.reduce(g, rec.actions[i].a, rec.actions[i].s);
      if(r.error) return null;
      g = r.state;
    }
    return markOf(g);
  } catch(e){ return null; }
}

/* one second try, watched from its session's own steps */
function track(d, env){
  env = env || root;
  var J = env.DawnJudge, t = {act: null, from: null, both: null, done: false}, paying = false, until = untilOf(d);
  t.step = function(step){
    if(step.seat !== SEAT) return;
    if(!t.act){ t.act = step.action; t.from = step.prev; paying = !!J.pendingOf(step.next); return; }
    if(paying && step.action.t === "payCancel"){ t.act = null; t.from = null; }
    if(!J.pendingOf(step.next)) paying = false;
  };
  /* -> true the one time both tries can be compared: the turn the price runs to is done and the game goes on */
  t.see = function(g){
    if(t.done || !g || !t.act || g.over || (g.turn | 0) <= until) return false;
    t.done = true; t.both = markOf(g); return true;
  };
  return t;
}

/* the move made this time, said as the Review says one: {line, face, same (as the first time), coach (it is the Coach's call)} */
function moveOf(t, d, env){
  env = env || root;
  if(!t || !t.act || !t.from) return null;
  var R = RV(env), line = R.passWords(env, t.from, t.act, env.DawnSparring.moveLine(t.from, SEAT, t.act) || "Pass");
  return {line: line, face: R.cardOf(t.from, t.act), act: t.act, same: R.sameIn(t.from, t.act, d.acts.you), coach: R.sameIn(t.from, t.act, d.acts.coach)};
}

/* ---- words ---- */
/* how a game ended: {kind: "won"|"lost"|"drew", line} from its mark. `foe` is the name on the table. */
function ending(m, foe){
  var o = m.over || {}, w = o.winner, life = m.life[0] + " life to " + m.life[1], on = " on turn " + m.turn;
  if(w == null) return {kind: "drew", line: "A draw" + on + ", " + life};
  if(w === SEAT) return {kind: "won", line: "You won" + on + ", " + life};
  return {kind: "lost", line: (/^conce/.test(o.how || "") ? "You conceded" : o.how === "clock" ? "You ran out of time" : foe + " won") + on + ", " + life};
}
/* what this try changed against the first one, at the same moment of the game; life only, because life is what both boards print */
function changed(a, b, foe){
  if(!a) return null;
  if(a.over) return "The first time, the game was already over by now.";
  var you = b.life[0] - a.life[0], them = b.life[1] - a.life[1], out = [];
  if(you) out.push(Math.abs(you) + (you > 0 ? " more" : " less") + " life for you");
  if(them) out.push(Math.abs(them) + (them > 0 ? " more" : " less") + " life for " + foe);
  return out.length ? "This time: " + out.join(", ") + "." : "The life totals came out the same.";
}
/* one line for the Review's turn, once the player has been back to it */
function triedLine(t, d, state, foe, env){
  if(!t || !t.act) return null;
  var m = moveOf(t, d, env), g = state && state.over ? markOf(state) : null;
  return m.line + ". " + (g ? ending(g, foe).line + "." : t.both ? "Then you had " + t.both.life[0] + " life, " + foe + " " + t.both.life[1] + "." : "You came back before the turn was done.");
}
/* the box beside the hand while the choice is still open (ui/coach.js draws it where the Coach stands) */
function asCall(d){ return {k: "Last time", line: d.you, why: "Same cards, same board. Play it another way.", action: null}; }

/* ---- drawing ---- */
var P = root.htmPreact || {}, html = P.html;
function Num(p){ return html`<b class=${p.a == null || p.a === p.b ? "" : (p.b > p.a) === p.good ? "up" : "down"}>${p.b}</b>`; }
/* BOTH TRIES, SIDE BY SIDE: the choice, then where each one led by the end of the turn the Coach priced it to */
function Both(p){
  var d = p.d, t = p.t, foe = p.foe, m = moveOf(t, d), a = p.first, b = t.both, R = RV(), Card = R.Card, st = P.useState(null), read = st[0], setRead = st[1], esc = P.useRef(null);
  esc.current = function(){ if(read) setRead(null); else p.onOn(); };
  P.useEffect(function(){
    var k = function(e){ if(e.key !== "Escape") return; e.preventDefault(); e.stopImmediatePropagation(); esc.current(); };
    root.addEventListener("keydown", k, true); return function(){ root.removeEventListener("keydown", k, true); };
  }, []);
  var ico = function(act, line){ return /block/i.test(line) ? "shield" : act && act.t === "pass" ? "next" : "dots"; }, row = function(label, i, good){
    return html`<div class="ag-row" data-b=${"both-life-" + i}><b>${a && !a.over ? a.life[i] : "–"}</b><span>${label}</span><${Num} a=${a && !a.over ? a.life[i] : null} b=${b.life[i]} good=${good}/></div>`; };
  return html`<div class="scr f8 rise" data-b="both"><div class="frame"><div class="scrim"></div>
    <div class="sheet mn rvs ag" data-b="both-sheet" role="dialog" aria-label="Both tries"><div class="mh"><h2>Turn ${d.turn}, both ways</h2><span class="chip br">Second try</span></div>
      <div class="mb"><div class="rv-two">
          <div class="rv-line you" data-b="both-first"><span class="k">First time</span><${Card} c=${d.faces && d.faces.you} icon=${ico(d.acts.you, d.you)} onRead=${setRead}/><b>${d.you}</b></div>
          <div class="rv-line now" data-b="both-now"><span class="k">This time</span><${Card} c=${m.face} icon=${ico(m.act, m.line)} onRead=${setRead}/><b>${m.line}</b></div></div>
        <div class="ag-tab"><p class="ag-when" data-b="both-when">By the end of turn ${b.turn - 1}</p>${row("Your life", 0, true)}${row(foe + "'s life", 1, false)}</div>
        <p class="ag-say" data-b="both-say">${changed(a, b, foe)}</p>
        <p class="ag-coach" data-b="both-coach">${m.coach ? "You played the Coach's call." : (m.same ? "You made the same choice again. " : "") + "The Coach's call was: " + d.coach + "."}</p></div>
      <div class="foot"><button class="btn w100" data-tap data-b="both-on" onClick=${p.onOn}>Play on</button><div class="row"><button class="btn sec" data-tap data-b="both-again" onClick=${p.onAgain}>Try once more</button><button class="btn sec" data-tap data-b="both-back" onClick=${p.onBack}>Back to the review</button></div></div>
    </div><${R.Read} c=${read} onClose=${function(){ setRead(null); }}/></div></div>`;
}
/* the second try's result: how each game ended, over the buttons that lead back (F7's `extra`; a real game's plate says what it did for the record) */
function kit(o){
  var end = function(m, k, label){ if(!m || !m.over) return null; var e = ending(m, o.foe); return html`<div class=${"ag-end " + e.kind} data-b=${"end-" + k}><span class="k">${label}</span><i>${e.kind}</i><p>${e.line}</p></div>`; };
  return {cls: "ag7", cap: null, plate: html`<div class="agp" data-b="plate">${end(o.first, "first", "First time")}${end(o.now, "now", "This time")}</div>`,
    acts: {a: {label: "Try once more", onClick: o.onAgain}, b: {label: "Leave", onClick: o.onLeave}, c: {label: "Back to the review", onClick: o.onBack}}};
}

return {cut: cut, untilOf: untilOf, markOf: markOf, firstMark: firstMark, track: track, moveOf: moveOf, ending: ending, changed: changed, triedLine: triedLine, asCall: asCall, Both: Both, kit: kit};
});
