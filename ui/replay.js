/* ============================================================
   ui/replay.js — DawnUIReplay: THE REPLAY (A2, v9.34; docs/AFTER-THE-GAME.md section 5). A finished game watched again on the real table: the same
   cards, sounds and announcer (ui/table.js `Live`, its `watch` prop), fed from the record instead of from a player.

   IT IS NOT A GAME. Nobody holds the move: `submit` refuses, there is no save slot, no clock, no record, and nothing is asked. The rules decide
   nothing new either: every state is the record's own, dealt by ui/again.js and stepped through `judge.reduce`.

     tape(rec, env)     PURE: the whole game laid out once -> {deal, n, turns: [{turn, who, at, state}], stops, xs, life, pads}. A STOP is a place worth
                        standing at: just before something is said, or just before a choice of yours (passes and payments are run through, never stopped in).
                        One state is kept for each turn, so a jump plays at most one turn forward.
     reel(rec, env)     the session the table is given: ui/session.js's surface, plus at() last() on() go(k) turnOn() turnBack() choice() onJump(fn).
                        A step ON is told (`onStep`, as in a game); a jump is silent (`onJump`, then the new state).
     eyes(open)         what the table draws: the seat's own view, or with the hands open each side as its owner sees it (nobody's deck order, ever)
     Screen(props)      {home, turn, span, director, pace, onExit}: the table with the bar under it. `turn`: play that turn and stop at its end; `span` {from, to}
                        (a highlight, ui/moments.js): only from where it was played to where it landed.
                        `home.me`: somebody else's game (ui/send.js, another table of a tournament, ui/cup.js): this side goes by its hero's name, never by "You"
   Loaded with Look back (ui/lazy.js, group "review"), with ui/replay.css.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIReplay = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var SEAT = 0, WHY = "This is a replay. Tap Play from here to play it yourself.";

/* ---------------- the tape ---------------- */
function tape(rec, env){
  env = env || root;
  var J = env.DawnJudge, A = env.DawnAnnounce, PAD = env.DawnUIPad, AG = env.DawnUIAgain;
  var deal = AG.table(rec, env), g = deal.state, n = rec.actions.length, begin = 0;
  var hp = function(s){ return [s.sides[0].hp, s.sides[1].hp]; };
  var turns = [{turn: g.turn | 0, who: g.turnPlayer, at: 0, state: g}], life = [hp(g)], pads = [PAD.empty(hp(g))], mine = {}, told = {}, spoke = [];
  for(var i = 0; i < n; i++){
    var x = rec.actions[i];
    if(!J.pendingOf(g)) begin = i;   /* a play, its payment and its settling are one thing: it begins where the card was chosen */
    if(x.a && x.a.t !== "pass" && AG.isChoice(g, x, env)) mine[i] = true;
    var r = J.reduce(g, x.a, x.s);
    if(r.error) throw new Error("move " + (i + 1) + " of " + n + " is not allowed here");
    var step = {seat: x.s, action: x.a, prev: g, next: r.state};
    spoke[i] = A.say(step, SEAT).some(function(l){ return l.k !== "close"; });
    if(spoke[i]) told[begin] = true;
    g = r.state; pads.push(PAD.record(pads[i], step, SEAT)); life.push(hp(g));
    if((g.turn | 0) !== turns[turns.length - 1].turn) turns.push({turn: g.turn | 0, who: g.turnPlayer, at: i + 1, state: g});
  }
  /* the stops: a stretch in which nothing was said runs on into the next one, unless a choice of yours stands between them */
  var stops = [0], heard = false;
  for(i = 1; i < n; i++){ heard = heard || spoke[i - 1]; if(mine[i] || told[i] && heard){ stops.push(i); heard = false; } }
  if(n) stops.push(n);
  var t = {rec: rec, deal: deal, n: n, turns: turns, stops: stops, life: life, pads: pads, end: g};
  t.xs = stops.map(function(p){ return xOf(t, p); });
  return t;
}
/* the turn a position stands in, as an index of `turns` */
function turnAt(t, p){ var i = t.turns.length - 1; while(i > 0 && t.turns[i].at > p) i--; return i; }
/* where a position lies on the life line, 0..1: every turn is as wide as the next, and its moves share it out */
function xOf(t, p){
  var i = turnAt(t, p), a = t.turns[i].at, b = i + 1 < t.turns.length ? t.turns[i + 1].at : t.n;
  return t.n ? (i + (b > a ? (p - a) / (b - a) : 0)) / t.turns.length : 0;
}
/* the first stop of turn index `i` (its opening already done), and the last one before the next turn begins */
function firstStop(t, i){ var k = t.stops.findIndex(function(p){ return p >= t.turns[i].at; }); return k < 0 ? t.stops.length - 1 : k; }
function lastStop(t, i){ return i + 1 < t.turns.length ? firstStop(t, i + 1) : t.stops.length - 1; }
/* the stops a watch runs between: the whole turn `i`, or the stretch of it from where a thing was played to just after it landed */
function windowOf(t, i, span){
  var a = firstStop(t, i), b = lastStop(t, i); if(!span || span.from == null) return [a, b];
  for(var k = a; k < t.stops.length && t.stops[k] <= span.from; k++) a = k;
  if(span.to == null) return [a, t.stops.length - 1];   /* a link to one place (ui/send.js): from there on */
  for(b = a; b < t.stops.length - 1 && t.stops[b] <= span.to; ) b++;
  return [a, b];
}
/* the stop nearest to a place on the line */
function stopNear(t, x){ var best = 0; t.xs.forEach(function(v, k){ if(Math.abs(v - x) < Math.abs(t.xs[best] - x)) best = k; }); return best; }
/* the state at a position, played from the start of its turn; `steps`: what was played to get there */
function stateAt(t, p, env){
  var J = (env || root).DawnJudge, from = t.turns[turnAt(t, p)], g = from.state, steps = [];
  for(var i = from.at; i < p; i++){ var x = t.rec.actions[i], next = J.reduce(g, x.a, x.s).state; steps.push({seat: x.s, action: x.a, prev: g, next: next}); g = next; }
  return {state: g, steps: steps};
}
/* both life totals as steps down the page: the one line says who was ahead, and when it turned. `upto`: no further than that position */
function lifePath(t, seat, upto){
  var top = 1; t.life.forEach(function(v){ top = Math.max(top, v[0], v[1]); });
  var y = function(v){ return (100 - 100 * Math.max(0, v) / top).toFixed(1); }, was = t.life[0][seat], d = "M0 " + y(was);
  t.life.forEach(function(v, p){ if(v[seat] !== was && !(p > upto)){ was = v[seat]; d += "H" + (1000 * xOf(t, p)).toFixed(1) + "V" + y(was); } });
  return d + "H" + (upto == null ? 1000 : +(1000 * xOf(t, upto)).toFixed(1));
}
/* how many turns the line of a game you do not know the end of has room for (J591): always one more than you have seen, never fewer than six,
   growing two at a time as you watch; the game's own length only once you have seen its end */
function scaleOf(t, upto){ return upto >= t.stops[t.stops.length - 1] ? t.turns.length : Math.max(6, 2 * Math.ceil((turnAt(t, upto) + 2) / 2)); }

/* ---------------- the session ---------------- */
function reel(rec, env){
  env = env || root;
  var J = env.DawnJudge, AG = env.DawnUIAgain, t = tape(rec, env), at = 0, g = t.turns[0].state, subs = new Set(), steps = new Set(), jumps = new Set();
  var on = function(set, fn){ set.add(fn); return function(){ set.delete(fn); }; }, say = function(set, x){ set.forEach(function(fn){ fn(x); }); };
  var s = {
    seat: SEAT, tape: t, names: t.deal.names, heroKeys: t.deal.heroKeys, heroArt: function(i){ return t.deal.art[i]; }, heroCard: function(i){ return t.deal.card[i] || null; },
    state: function(){ return g; }, view: function(){ return env.DawnView.view(g, SEAT); },
    /* nobody holds the move, and nothing here can make one */
    holder: function(){ return null; }, legal: function(){ return WHY; }, submit: function(){ return WHY; }, suggest: function(){ return null; },
    subscribe: function(fn){ return on(subs, fn); }, onStep: function(fn){ return on(steps, fn); }, onJump: function(fn){ return on(jumps, fn); },
    at: function(){ return at; }, last: function(){ return t.stops.length - 1; }, pos: function(){ return t.stops[at]; }, turn: function(){ return turnAt(t, t.stops[at]); },
    /* one stop forward, told as it was in the game; false at the end */
    on: function(){
      if(at >= t.stops.length - 1) return false;
      for(var i = t.stops[at]; i < t.stops[at + 1]; i++){ var x = rec.actions[i], prev = g; g = J.reduce(g, x.a, x.s).state; say(steps, {seat: x.s, action: x.a, prev: prev, next: g}); }
      at++; say(subs, g); return true;
    },
    /* anywhere, in silence */
    go: function(k){
      k = Math.max(0, Math.min(t.stops.length - 1, k | 0)); if(k === at) return false;
      var x = stateAt(t, t.stops[k], env); at = k; g = x.state; say(jumps, x.steps); say(subs, g); return true;
    },
    turnOn: function(){ var i = s.turn(); return s.go(i + 1 < t.turns.length ? firstStop(t, i + 1) : t.stops.length - 1); },
    /* to the start of this turn; from there, to the one before */
    turnBack: function(){ var i = s.turn(), a = firstStop(t, i); return s.go(at > a || i === 0 ? a : firstStop(t, i - 1)); },
    /* the player's own choice, if the next move was one (ui/again.js `choiceOf`): where Play from here sits them down */
    choice: function(){ var p = t.stops[at], x = rec.actions[p]; return x && AG.isChoice(g, x, env) ? AG.choiceOf(p, g, x, env) : null; },
    pad: function(){ return t.pads[t.stops[at]]; },
    start: function(){}, dispose: function(){ subs.clear(); steps.clear(); jumps.clear(); }
  };
  return s;
}
/* THE LAST ACT AFTER A JUMP (ui/lastact.js): what the turn so far would have left standing in the middle of the table, told to nobody */
function lastAct(steps, names, me){
  var AV = root.DawnUIAnnounce, N = root.DawnUINotices, LA = root.DawnUILastAct, who = function(i){ return i === SEAT ? String(me || "You").toUpperCase() : String(names[i] || "They").toUpperCase(); };
  if(!AV || !N || !LA) return {act: null, atk: null};
  return steps.reduce(function(last, step){ return AV.beatsFor(step, SEAT, {names: names, me: me}).reduce(function(l, d){ return LA.fold(l, d, N.noticeOf(d, who), who); }, last); }, LA.EMPTY);
}

/* ---------------- what the table draws ---------------- */
function eyes(both, env){
  return function(state, me){
    var V = (env || root).DawnView, v = V.view(state, me);
    if(!both) return v;
    var theirs = V.view(state, 1 - me).sides[1 - me];
    return Object.assign({}, v, {sides: v.sides.map(function(sd, i){ return i === me ? sd : theirs; })});
  };
}

/* ---------------- the page ---------------- */
var P = root.htmPreact || {}, html = P.html;
var TICK = 60, BREATH = 160;
var ICON = {play: "M8 4.5v15l12-7.5z", pause: "M6.5 5h4v14h-4zM13.5 5h4v14h-4z", again: "M12 3.2a8.8 8.8 0 1 1-8.3 5.9l2.6.9A6 6 0 1 0 12 6v3.6L6.8 4.8 12 0z", back: "M15.5 4 7.5 12l8 8 2-2-6-6 6-6z"};
function Icon(p){ return html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d=${ICON[p.n]} fill="currentColor"/></svg>`; }

/* THE LIFE LINE IS THE SLIDER: a finger anywhere on it goes to the nearest stop. Turns are numbered under it, as many as there is room for. */
function Line(p){
  var t = p.s.tape, box = P.useRef(null), held = P.useRef(false), g = p.s.state(), T = t.turns[p.s.turn()];
  /* ANOTHER TABLE OF YOUR TOURNAMENT (J576): nobody has told you how it ends, so its line is drawn only as far as you have watched, on a scale
     that does not say how long it is (J591), and a finger goes no further than you have been */
  var far = P.useRef(0), end = far.current = Math.max(far.current, p.s.at()), n = p.veil ? scaleOf(t, t.stops[end]) : t.turns.length, grow = n / t.turns.length, every = Math.ceil(n / 12), x = t.xs[p.s.at()] / grow;
  var paths = p.veil ? [0, 1].map(function(i){ return lifePath(t, i, t.stops[end]); }) : p.paths, marks = [];
  for(var k = 0; k < n; k++){ var q = t.turns[k]; marks.push({turn: q ? q.turn : t.turns[0].turn + k, who: q && !(p.veil && q.at > t.stops[end]) ? (q.who === SEAT ? " y" : " o") : ""}); }
  var to = function(e){ var r = box.current.getBoundingClientRect(), k = stopNear(t, grow * Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))); p.onGo(p.veil ? Math.min(k, end) : k); };
  var down = function(e){ held.current = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch(_){} to(e); }, up = function(){ held.current = false; };
  return html`<div class="rp-line" data-b="replay-line" role="slider" tabindex="0" aria-label="The game, from its first move to its last" aria-valuemin="0" aria-valuemax=${p.veil ? end : p.s.last()} aria-valuenow=${p.s.at()}
      aria-valuetext=${"Turn " + T.turn + ", " + (T.who === SEAT ? "yours" : p.foe + "'s") + ". You " + g.sides[SEAT].hp + " life, " + p.foe + " " + g.sides[1 - SEAT].hp} onPointerDown=${down} onPointerMove=${function(e){ if(held.current) to(e); }} onPointerUp=${up} onPointerCancel=${up}>
    <div class="rp-plot" ref=${box}>${marks.map(function(q, i){ return html`<i class=${"tk" + q.who} style=${"left:" + 100 * i / n + "%;width:" + 100 / n + "%"}>${i % every === 0 ? html`<b class=${i / every % 2 ? "x" : ""}>${q.turn}</b>` : null}</i>`; })}
      <svg viewBox=${"0 0 " + (1000 * grow).toFixed(1) + " 100"} preserveAspectRatio="none" aria-hidden="true"><path class="o" d=${paths[1]}/><path class="y" d=${paths[0]}/></svg>
      <i class="knob" data-b="replay-knob" style=${"left:" + (100 * x).toFixed(2) + "%"}></i></div></div>`;
}
function Bar(p){
  var s = p.s, a = s.at(), end = a === s.last(), d = s.choice(), T = s.turn();
  var b = function(id, words, label, off, fn){ return html`<button class="rp-b" data-tap data-b=${"replay-" + id} aria-label=${label} disabled=${off} onClick=${fn}><span>${words[0]}</span><span>${words[1]}</span></button>`; };
  return html`<div class="rp-bar scr" data-b="replay-bar" role="group" aria-label="Replay">
    <${Line} s=${s} foe=${p.foe} paths=${p.paths} veil=${p.veil} onGo=${p.onGo}/>
    <button class=${"rp-w eye" + (p.open ? " on" : "")} data-tap data-b="replay-eye" aria-pressed=${p.open} onClick=${p.onEye}><span>Their hand:</span> <span>${p.open ? "shown" : "hidden"}</span></button>
    <button class="rp-w try" data-tap data-b="replay-try" disabled=${!d} aria-label=${d ? "Play from here, turn " + d.turn : "Play from here. Only where the next move was a choice of yours"} onClick=${function(){ p.onTry(d); }}><span>Play from</span> <span>here</span></button>
    <${root.DawnUISend.Button} b="replay-send" cls="rp-w snd" label=${a && !end ? "Send this moment" : "Send this game"} onClick=${p.onSend}/>
    <div class="rp-ctl"><button class="rp-b bk" data-tap data-b="replay-back" aria-label="Back" onClick=${p.onBack}><${Icon} n="back"/></button>
      ${b("turn-back", ["Turn", "back"], "One turn back", a === 0, p.onTurnBack)}${b("step-back", ["Step", "back"], "One step back", a === 0, p.onStepBack)}
      <button class="rp-b go" data-tap data-b="replay-play" aria-label=${p.playing ? "Pause" : end ? "Watch it again" : "Play"} onClick=${p.onPlay}><${Icon} n=${p.playing ? "pause" : end ? "again" : "play"}/></button>
      ${b("step-on", ["Step", "on"], "One step on", end, p.onStepOn)}${b("turn-on", ["Turn", "on"], "One turn on", end || T === s.tape.turns.length - 1 && a === s.last(), p.onTurnOn)}</div></div>`;
}

function Screen(p){
  var home = p.home, md = P.useState(null), made = md[0], setMade = md[1], tk = P.useState(0), bump = function(){ tk[1](function(n){ return n + 1; }); };
  var pl = P.useState(false), playing = pl[0], setPlaying = pl[1], op = P.useState(false), both = op[0], setBoth = op[1], pd = P.useState(false), pad = pd[0], setPad = pd[1];
  var until = P.useRef(null), alive = P.useRef(true), pager = P.useRef({}).current, act = P.useRef({}), d = p.director, s = made && made.s;
  var K = root.DawnUIFlow, AG = root.DawnUIAgain, busy = function(){ return !!(d && d.depth && d.depth() > 0); };
  /* the page is drawn first, then the game is laid out (tens of milliseconds on a phone) */
  P.useEffect(function(){
    var t = setTimeout(function(){ try { var x = reel(home.rec, root); setMade({s: x, paths: [lifePath(x.tape, 0), lifePath(x.tape, 1)]}); } catch(e){ setMade({err: String(e && e.message || e)}); } }, 30);
    return function(){ alive.current = false; clearTimeout(t); if(d && d.tapThrough) d.tapThrough(); };
  }, []);
  P.useEffect(function(){
    if(!s) return;
    var off = s.subscribe(function(){ bump(); if(home.seen && s.at() === s.last()) home.seen(); }), i = p.turn == null ? -1 : s.tape.turns.findIndex(function(x){ return x.turn === p.turn; });
    if(i >= 0){ var w = windowOf(s.tape, i, p.span); s.go(w[0]); until.current = w[1]; }
    setPlaying(true);
    var calm = s.onJump(function(){ var e = root.document.querySelector('.rpw [data-b="handrow"]'); if(e) e.scrollLeft = 0; });   /* another moment: the hand is read from its first card */
    return function(){ off(); calm(); s.dispose(); };
  }, [s]);
  /* PLAY: the next step waits until the table has finished telling this one, then a breath. An effect is put away only after the page is drawn, so
     what pauses stops the clock itself (`tick`): on a busy phone one more step was taken under a button that said Play (v9.44) */
  var tick = P.useRef(0);
  P.useEffect(function(){
    if(!playing || !s) return;
    var sp = K.store(K.K_SPEED), breath = p.pace != null && +p.pace === 0 ? 0 : BREATH * (sp === "instant" ? .3 : sp === "quick" ? .6 : 1), calm = 0;
    var t = setInterval(function(){
      if(busy()){ calm = 0; return; }
      calm += TICK; if(calm < breath) return; calm = 0;
      if(until.current != null && s.at() >= until.current || !s.on() || s.at() === s.last()){ clearInterval(t); until.current = null; setPlaying(false); }   /* cleared here and now: the page may tick once more before it draws the pause (WebKit) */
    }, TICK);
    tick.current = t; return function(){ clearInterval(t); };
  }, [playing, s]);
  P.useEffect(function(){
    var hid = function(){ if(root.document.hidden){ clearInterval(tick.current); setPlaying(false); } };
    var key = function(e){
      if(e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !act.current.on) return;
      var f = e.key === "ArrowRight" ? act.current.on : e.key === "ArrowLeft" ? act.current.back : e.key === " " && !(e.target && /^(BUTTON|A)$/.test(e.target.tagName)) ? act.current.play : null;
      if(f){ e.preventDefault(); e.stopImmediatePropagation(); f(); }
    };
    root.document.addEventListener("visibilitychange", hid); root.addEventListener("keydown", key, true);
    return function(){ root.document.removeEventListener("visibilitychange", hid); root.removeEventListener("keydown", key, true); };
  }, []);
  var doors = AG.doors(p.onExit, p.pace), names = ["You", s ? root.DawnUIModel.heroName(s.names[1]) : ""];
  var leave = function(){ doors.back(home, p.span ? {at: null, turn: p.turn, tab: "moments"} : {at: null, tab: null, turn: s ? s.tape.turns[s.turn()].turn : p.turn}); };
  var sent = root.DawnUISend.useSend({rec: home.rec, end: s ? AG.markOf(s.tape.end) : null, steady: home.steady});
  if(!s) return html`<div class="stage fl" data-b="replay-wait"><${K.Sprite}/><div class="scr dealing"><div class="frame">${made && made.err
    ? html`<div class="failbox"><b>This game cannot be shown again.</b><p data-b="replay-err">${made.err}. The numbers are still there.</p><button class="btn" data-tap data-b="replay-back" aria-label="Back" onClick=${leave}>Back</button></div>`
    : html`<p role="status">Laying the game out again…</p><div class="foot"><${K.Thumb} onBack=${leave}/></div>`}</div></div></div>`;
  var halt = function(){ until.current = null; clearInterval(tick.current); setPlaying(false); };
  /* a step on is told whole: what is still being told lands first */
  var stepOn = function(){ halt(); if(!busy()) return s.on(); d.tapThrough(); d.idle().then(function(){ if(alive.current) s.on(); }); };
  var quiet = function(f){ return function(x){ halt(); f(x); }; };
  var stepBack = quiet(function(){ s.go(s.at() - 1); }), play = function(){ if(playing) return halt(); until.current = null; if(s.at() === s.last()) s.go(0); setPlaying(true); };
  /* Back (the button, the phone's own gesture) puts away what is open first: the pad, a card or a pile being read, a board page */
  var back = function(){
    if(pad) return setPad(false);
    if(root.document.querySelector(".rpw .inspect,.rpw .pilelayer")) return void root.dispatchEvent(new root.KeyboardEvent("keydown", {key: "Escape", cancelable: true}));
    if(pager.g && pager.g.page !== "table") return pager.go("table", "key"); leave();
  };
  act.current = pad ? {} : {on: stepOn, back: stepBack, play: play};
  var bar = html`<${Bar} s=${s} foe=${names[1]} paths=${made.paths} veil=${!!(home.cup && home.me)} open=${both} playing=${playing} onGo=${quiet(s.go)} onEye=${function(){ setBoth(!both); }} onTry=${function(c){ halt(); doors.again(home, c); }}
    onSend=${function(){ halt(); var i = s.at(); sent.go(i && i < s.last() ? {turn: s.tape.turns[s.turn()].turn, from: s.pos(), to: null} : null); }}
    onBack=${back} onTurnBack=${quiet(s.turnBack)} onStepBack=${stepBack} onPlay=${play} onStepOn=${stepOn} onTurnOn=${quiet(s.turnOn)}/>`;
  /* a card's tap reads it (nothing can be played), and the replay waits while it is read */
  var hands = function(on, look){
    var read = function(c, w){ return look(c, w, halt); };
    on.hand = function(c){ return read(c, "In your hand"); }; on.foe = function(c, w){ return read(c, w); }; on.wall = function(c){ return read(c, "Blocking"); };
    on.rail = function(x){ return read(x.card, x.tag || "Yours"); }; on.perm = function(who, x){ return read(x.card, who === "you" ? "Your arena" : "Their arena"); };
  };
  var g = s.state(), over = g.over && s.at() === s.last();
  return html`<div class=${"rpw" + (both ? " open" : "")} data-b="replay" data-at=${s.at()} data-pos=${s.pos()} data-playing=${playing ? "1" : "0"} style="display:contents">
    <${root.DawnUITable.Live} session=${s} director=${d} pager=${pager} paused=${pad} onPad=${function(){ halt(); setPad(true); }} watch=${{bar: bar, view: made.eyes = made.both === both ? made.eyes : (made.both = both, eyes(both)), open: both, hands: hands, last: function(x, n){ return lastAct(x, n, home.me); }, me: home.me}}/>
    ${over ? html`<div class="rp-end" data-b="replay-end" role="status">${AG.ending(AG.markOf(g), names[1], home.me).line}</div>` : null}
    ${sent.said ? html`<div class="rp-said">${sent.said}</div>` : null}
    ${pad ? html`<div class="stage fl ov"><${K.Sprite}/><${root.DawnUIPad.PadSheet} pad=${s.pad()} names=${[home.me || "You", names[1]]} first=${g.firstPlayer === 1 ? 1 : 0} turn=${g.turn | 0} onClose=${function(){ setPad(false); }}/></div>` : null}</div>`;
}

return {tape: tape, reel: reel, eyes: eyes, xOf: xOf, turnAt: turnAt, firstStop: firstStop, lastStop: lastStop, windowOf: windowOf, stopNear: stopNear, stateAt: stateAt, lifePath: lifePath, scaleOf: scaleOf, lastAct: lastAct, Screen: Screen, WHY: WHY};
});
