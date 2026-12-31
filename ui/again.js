/* ============================================================
   CRESCENDO — ui/again.js  ·  DawnUIAgain: PLAY FROM HERE (W4, v9.19; from Look back since v9.33). One tap sits the player back down at a choice
   they made, with the same cards against the same foe, to play it another way.

   IT IS NOT A GAME. Nothing about it is recorded: it carries ctx {kind: "again"}, `gameOf` (ui/circuit-play.js) answers null for it, and its
   session (`apart`, ui/session.js) has no save slot to write or to clear. The first game's own result and Look back are laid out again on the way back.
   NO RULE AND NO JUDGEMENT OF ITS OWN: the seat is the record cut short (`cut`), dealt again and replayed through `judge.reduce`; the foe answers
   by its own policy; the deck lies in the same order, because the seed is the same. Nobody says which try was better (RULING, user, 2026-12-26:
   no coaching beyond the tutorial): both are laid side by side, read off two states.

     dealt(rec, env)        the record's deal, before any action (ui/tally.js counts from the same one)
     choices(rec, env)      every choice the player made in it; `choiceOf` is one of them: {i, turn, mine (their own turn), you: words, acts, faces}
     doors(exit, pace)      the ways between a finished game, a second try and the replay
     cut(rec, i)            the record as it stood when choice `i` was to be made
     untilOf(d)             the turn both tries are read at the end of: this one, or (at the foe's) the player's own next
     markOf(g) · firstMark(rec, until, env)    what stood there: the life of both, or the game over by then
     track(d, seat)         what the player did this time, and the moment both tries can be laid side by side; a payment taken back is no choice
     changed(a, b, foe) · ending(end, foe, me?)     the two outcomes, in words (`me`: a guest reads the player's name, ui/send.js)
     Card · Read            a card as the table draws it (a tap reads it) · that card, large
     Both(props) · kit(...) · asCall(d)        the sheet · the result's plate and buttons · "Last time", the box beside the hand
   Loaded with Look back (ui/lazy.js, group "review"): a page that never opens it never downloads this.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIAgain = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var SEAT = 0;
/* ---- one choice, read off the record ---- */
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

/* the record's deal, before any action: the whole table (names, art, cards), or its state alone */
function table(rec, env){
  env = env || root;
  return env.DawnUISession.deal({hero: rec.hero, foe: rec.foe, seed: String(rec.seed), first: rec.first === 1 ? 1 : 0, askPitch: rec.askPitch === true, board: rec.board || null, wear: rec.wear}, env);
}
function dealt(rec, env){ return table(rec, env).state; }
/* the record's move `i`, made from state `g`: a real choice when the move was the player's, no cost was being paid and more than one was legal.
   A concede ends the game (J93): it is a choice to stop, never a place to sit down again. */
function isChoice(g, x, env){
  var J = (env || root).DawnJudge;
  return x.s === SEAT && !!x.a && x.a.t !== "concede" && x.a.t !== "timeout" && !J.pendingOf(g) && J.waitingOn(g) === SEAT && (J.moves(g, SEAT) || []).length > 1;
}
function choiceOf(i, g, x, env){
  env = env || root;
  return {i: i, turn: g.turn | 0, mine: g.turnPlayer === SEAT, acts: {you: x.a}, you: passWords(env, g, x.a, env.DawnSparring.moveLine(g, SEAT, x.a) || "Pass"), faces: {you: cardOf(g, x.a)}, ...(x.d ? {clk: true} : {})};
}
/* every choice in the record, each with the state it was made from (a drill's reader, and the replay's) */
function choices(rec, env){
  env = env || root;
  var g = dealt(rec, env), out = [];
  for(var i = 0; i < rec.actions.length; i++){
    var x = rec.actions[i];
    if(isChoice(g, x, env)){ var c = choiceOf(i, g, x, env); c.state = g; out.push(c); }
    var r = env.DawnJudge.reduce(g, x.a, x.s);
    if(r.error) throw new Error("the game could not be replayed (move " + (i + 1) + ")");
    g = r.state;
  }
  return out;
}
function faceOf(c){ return Object.assign({name: c.name, pitch: c.pitch | 0, img: c.img || null}, c.hz ? {hz: true} : null); }
/* the card a move is made with, wherever it stands on the player's side (hand, arsenal, gear, the board, a pile), or null: a pass, a choice */
function cardOf(g, a){
  if(!g || !a || a.uid == null) return null;
  var u = String(a.uid).replace(/^gp(?=\d+$)/, ""), sd = (g.sides && g.sides[SEAT]) || {}, hit = null;
  Object.keys(sd).forEach(function(k){
    if(hit) return;
    [].concat(sd[k] || []).some(function(x){ var c = x && x.card && x.card.name ? x.card : x; if(!c || typeof c !== "object" || !c.name || String(c.uid) !== u && String(x.uid) !== u) return false; hit = faceOf(c); return true; });
  });
  return hit;
}


function cut(rec, i){ return Object.assign({}, rec, {actions: rec.actions.slice(0, i)}); }
function untilOf(d){ return d.mine ? d.turn : d.turn + 1; }
function markOf(g){ return {turn: g.turn | 0, life: [g.sides[SEAT].hp | 0, g.sides[1 - SEAT].hp | 0], over: g.over || null}; }
/* where the first try stood once turn `until` was done, or how it had ended by then; null for a record the rules refuse */
function firstMark(rec, until, env){
  env = env || root;
  try {
    var g = dealt(rec, env);
    for(var i = 0; i < rec.actions.length && !g.over && (g.turn | 0) <= until; i++){
      var r = env.DawnJudge.reduce(g, rec.actions[i].a, rec.actions[i].s);
      if(r.error) return null;
      g = r.state;
    }
    return markOf(g);
  } catch(e){ return null; }
}

/* THE DOORS BETWEEN THEM: a finished game's result, a second try at it, and its replay (ui/replay.js). `exit` is the router's, `pace` the page's own.
   `home` is the finished game as its result held it (ui/app.js `homeOf`); it is carried whole, so every way back finds it as it was left. */
function doors(exit, pace){
  var seat = function(h, rec, ended){ return root.DawnUISession.openLocal({query: Object.assign({}, pace != null ? {pace: pace} : {}, h.steady ? {search: "0"} : {}), resume: rec, apart: true, ended: ended}, root); };
  var to = function(f){ var x; try { x = f(); } catch(e){ x = {screen: "fail", why: String(e && e.message || e)}; } exit(x); };
  return {
    again: function(home, d){ to(function(){ return {screen: "table", session: seat(home, cut(home.rec, d.i)), ctx: {kind: "again"}, again: {home: home, d: d}}; }); },
    back: function(home, more){ if(home.guest) return exit({screen: "shared", shared: Object.assign({}, home, more)});   /* somebody's game, sent as a link (ui/send.js) */
      if(home.cup) return exit({screen: "cup", room: home.cup !== true});   /* another table of your tournament (ui/cup.js) */
      if(home.shelf) return exit({screen: "look", look: Object.assign({}, home, more)});   /* a kept game (ui/shelf.js) */
      to(function(){ return {screen: "table", session: seat(home, home.rec, true), ctx: home.ctx, ended: Object.assign({}, home, more)}; }); },
    watch: function(home, turn, span){ exit({screen: "replay", replay: {home: home, turn: turn, span: span}}); }
  };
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

/* the move made this time: {line, face, same (as the first time)} */
function moveOf(t, d, env){
  env = env || root;
  if(!t || !t.act || !t.from) return null;
  var line = passWords(env, t.from, t.act, env.DawnSparring.moveLine(t.from, SEAT, t.act) || "Pass");
  return {line: line, face: cardOf(t.from, t.act), act: t.act, same: sameIn(t.from, t.act, d.acts.you)};
}

/* ---- words ---- */
/* how a game ended: {kind: "won"|"lost"|"drew", line} from its mark. `foe` is the name on the table. */
function ending(m, foe, me){
  var o = m.over || {}, w = o.winner, life = m.life[0] + " life to " + m.life[1], on = " on turn " + m.turn;
  if(w == null) return {kind: "drew", line: "A draw" + on + ", " + life};
  if(w === SEAT) return {kind: "won", line: (me || "You") + " won" + on + ", " + life};
  return {kind: "lost", line: (/^conce/.test(o.how || "") ? (me || "You") + " conceded" : o.how === "clock" ? (me || "You") + " ran out of time" : foe + " won") + on + ", " + life};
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
/* one line for Look back's turn, once the player has been back to it */
function triedLine(t, d, state, foe, env){
  if(!t || !t.act) return null;
  var m = moveOf(t, d, env), g = state && state.over ? markOf(state) : null;
  return m.line + ". " + (g ? ending(g, foe).line + "." : t.both ? "Then you had " + t.both.life[0] + " life, " + foe + " " + t.both.life[1] + "." : "You came back before the turn was done.");
}
/* the box beside the hand while the choice is still open (ui/coach.js draws it where the Coach stands) */
function asCall(d, me){ return {k: me ? me + " chose" : "Last time", line: d.you, why: "Same cards, same board. Play it another way.", action: null}; }

/* ---- drawing ---- */
var P = root.htmPreact || {}, html = P.html;
var COLOURS = ["", "red", "yellow", "blue"];
/* a card as the table draws it (its face, its pitch strip), and a tap reads it; a move with no card is an empty slot with its own mark */
var STRIP = ["", "red", "yellow", "blue"];
function RvCard(p){
  var html = root.htmPreact.html, c = p.c, Ico = root.DawnUIFlow && root.DawnUIFlow.Ico;
  if(!c) return html`<span class="cd none" aria-hidden="true">${Ico ? html`<${Ico} n=${p.icon || "next"}/>` : null}</span>`;
  return html`<button class=${"cd " + (STRIP[c.pitch | 0] || "") + (!c.img ? " word" : c.hz ? " hz" : "")} data-tap data-b="look-card" aria-label=${"Read " + c.name + colourWord(c)} onClick=${function(){ p.onRead(c); }}>${c.img ? html`<img alt="" src=${c.img} decoding="async"/>` : c.name}<span class="strip"></span></button>`;
}
function colourWord(c){ return COLOURS[c.pitch | 0] ? ", " + COLOURS[c.pitch | 0] : ""; }
/* a card, read: over the sheet, a tap anywhere puts it away */
function RvRead(p){
  var html = root.htmPreact.html, c = p.c;
  return c ? html`<div class="rvs-read" data-tap data-b="look-read" role="dialog" aria-modal="true" aria-label=${c.name} onClick=${p.onClose}><span class=${"cd" + (!c.img ? " word" : c.hz ? " hz" : "")}>${c.img ? html`<img alt=${c.name} src=${c.img}/>` : c.name}</span><span class="lab">Tap to close</span></div>` : null;
}
function Num(p){ return html`<b class=${p.a == null || p.a === p.b ? "" : (p.b > p.a) === p.good ? "up" : "down"}>${p.b}</b>`; }
/* BOTH TRIES, SIDE BY SIDE: the choice, then where each one led by the end of the turn (`untilOf`) */
function Both(p){
  var d = p.d, t = p.t, foe = p.foe, m = moveOf(t, d), a = p.first, b = t.both, Card = RvCard, st = P.useState(null), read = st[0], setRead = st[1], esc = P.useRef(null);
  esc.current = function(){ if(read) setRead(null); else p.onOn(); };
  P.useEffect(function(){
    var k = function(e){ if(e.key !== "Escape") return; e.preventDefault(); e.stopImmediatePropagation(); esc.current(); };
    root.addEventListener("keydown", k, true); return function(){ root.removeEventListener("keydown", k, true); };
  }, []);
  var ico = function(act, line){ return /block/i.test(line) ? "shield" : act && act.t === "pass" ? "next" : "dots"; }, row = function(label, i, good){
    return html`<div class="ag-row" data-b=${"both-life-" + i}><b>${a && !a.over ? a.life[i] : "–"}</b><span>${label}</span><${Num} a=${a && !a.over ? a.life[i] : null} b=${b.life[i]} good=${good}/></div>`; };
  return html`<div class="scr f8 rise" data-b="both"><div class="frame"><div class="scrim"></div>
    <div class="sheet mn rvs ag" data-b="both-sheet" role="dialog" aria-modal="true" aria-label="Both tries"><div class="mh"><h2>Turn ${d.turn}, both ways</h2><span class="chip br">Second try</span></div>
      <div class="mb"><div class="rv-two">
          <div class="rv-line you" data-b="both-first"><span class="k">${p.me || "First time"}</span><${Card} c=${d.faces && d.faces.you} icon=${ico(d.acts.you, d.you)} onRead=${setRead}/><b>${d.you}</b></div>
          <div class="rv-line now" data-b="both-now"><span class="k">${p.me ? "You" : "This time"}</span><${Card} c=${m.face} icon=${ico(m.act, m.line)} onRead=${setRead}/><b>${m.line}</b></div></div>
        <div class="ag-tab"><p class="ag-when" data-b="both-when">By the end of turn ${b.turn - 1}</p>${row("Your life", 0, true)}${row(foe + "'s life", 1, false)}</div>
        <p class="ag-say" data-b="both-say">${changed(a, b, foe)}</p>${m.same ? html`<p class="ag-same" data-b="both-same">You made the same choice again.</p>` : null}</div>
      <div class="foot"><button class="btn w100" data-tap data-b="both-on" onClick=${p.onOn}>Play on</button><div class="row"><button class="btn sec" data-tap data-b="both-again" onClick=${p.onAgain}>Try once more</button><button class="btn sec" data-tap data-b="both-back" onClick=${p.onBack}>${p.me ? "Back to that game" : "Back to the result"}</button></div></div>
    </div><${RvRead} c=${read} onClose=${function(){ setRead(null); }}/></div></div>`;
}
/* the second try's result: how each game ended, over the buttons that lead back (F7's `extra`; a real game's plate says what it did for the record) */
function kit(o){
  var end = function(m, k, label, me){ if(!m || !m.over) return null; var e = ending(m, o.foe, me); return html`<div class=${"ag-end " + e.kind} data-b=${"end-" + k}><span class="k">${label}</span><i>${e.kind}</i><p>${e.line}</p></div>`; };
  return {cls: "ag7", cap: null, plate: html`<div class="agp" data-b="plate">${end(o.first, "first", o.me ? "The game you were sent" : "First time", o.me)}${end(o.now, "now", "This time")}</div>`,
    acts: {a: {label: "Try once more", onClick: o.onAgain}, b: {label: "Leave", onClick: o.onLeave}, c: {label: o.me ? "Back to that game" : "Back to the result", onClick: o.onBack}}};
}

return {SEAT: SEAT, table: table, dealt: dealt, doors: doors, isChoice: isChoice, choiceOf: choiceOf, choices: choices, moveKey: moveKey, same: sameMove, sameIn: sameIn, passWords: passWords, cardOf: cardOf, Card: RvCard, Read: RvRead, cut: cut, untilOf: untilOf, markOf: markOf, firstMark: firstMark, track: track, moveOf: moveOf, ending: ending, changed: changed, triedLine: triedLine, asCall: asCall, Both: Both, kit: kit};
});
