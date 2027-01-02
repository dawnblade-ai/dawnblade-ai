/* ============================================================
   ui/cup.js — DawnUICup: THE TOURNAMENT'S PAGES (B10, docs/MULTIPLAYER.md 4.5). On demand (ui/lazy.js, group "cup"). engine/cup.js says what may be said and what
   it comes to, a desk keeps it (ui/cupdesk.js against the computer), this file asks and draws.

     Page {seed, pace, onBack, onPlay(match), onResume(saved), onExit(to)}     whichever of the three below it is time for
       Start    four players or eight
       Board    the draft: the chairs in the order they pick, the heroes, and the secret choice
       Tree     THE HOME OF A TOURNAMENT (Gem, J556): the whole bracket, your next game, and a look at every other table
       Quit     a sheet that asks before something ends
     The board and the bracket are a table of friends' too (ui/cuphall.js): its desk (ui/cupnet.js) has a clock, says who has sat down where, and has nobody to watch but the computers
     STORE       where the store keeps the one that is running, the end of your last game (ui/tablescreen.js writes it) and how many you won

   One tournament at a time, and it waits: Back never asks, because nothing is lost by it. Leaving the page, or losing it, ends nothing.
   EVERY OTHER TABLE CAN BE WATCHED, decided or not. An end that nobody has asked for is told by itself only while you are still in: once you are out, the next round's
   results come when you press for them, so that a final can be watched before anybody says who won it.
   The board wears the hero draft's clothes (ui/draft.css): the same tiles, marks and holds, and two touches for every word.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root, require("../engine/cup.js"), require("./cupdesk.js"));
  else root.DawnUICup = factory(root, root.DawnCup, root.DawnUICupDesk);
})(typeof self !== "undefined" ? self : this, function(root, C, DK){

var P = root.htmPreact || {}, html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef;
var F = function(){ return root.DawnUIFlow; }, cat = function(){ return F().catalog; }, nameOf = function(k){ return F().fullName(k); };
var STORE = {now: "cup", end: "cup.end", won: "cups"}, HOLD_MS = 700;
var bg = function(h){ return h ? "background-image:url(" + cat().art(h) + ")" : ""; };
var art = function(h){ return h ? "--art:url(" + cat().art(h) + ")" : ""; };
var cue = function(k, o){ var A = root.DawnUIAudio; if(A && A.cue) A.cue(k, o); };
/* a hero's name on a small tile: the second of two namesakes is told by its second name */
var label = function(h){ var n = nameOf(h); return / Between Worlds$/.test(n) ? html`${F().firstName(n)}<small>Between Worlds</small>` : n; };
var one = function(h){ var x = cat().byKey(h) || {}; return x.short || F().firstName(x.n || h); };
var CUP = "M7 3h10v2h4v2.6c0 2.4-1.8 4.3-4.3 4.6A5.2 5.2 0 0 1 13.2 15v3.2H16V21H8v-2.8h2.8V15a5.2 5.2 0 0 1-3.5-2.8C4.8 11.9 3 10 3 7.6V5h4zM5 7v.6c0 1.2.8 2.2 2 2.5V7zm14 0h-2v3.1c1.2-.3 2-1.3 2-2.5z", EYE = "M8 4.5v15l12-7.5z",
  GAVEL = "M10.4 3.3l4.3 4.3-7.1 7.1-4.3-4.3zM12 10.2l7.9 7.8-1.9 1.9-7.8-7.9zM3 19.4h8.4v2.1H3z";   /* a game whoever leads may settle: the hall's, never the page's alone */
function Mark(p){ return html`<svg class=${p.cls || ""} viewBox="0 0 24 24" aria-hidden="true"><path d=${p.d} fill="currentColor"/></svg>`; }

/* ---- the start ---- */
/* the bracket itself is the picture of the choice: lines from n chairs to one */
function lines(n){
  var h = 84, w = 150, r = C.rounds(n), out = "", step = w / (r + .4), k;
  for(k = 0; k < r; k++){ var m = n >> k, gap = h / m; for(var i = 0; i < m; i++){ var y = gap * (i + .5), x = 4 + k * step; out += "M" + x.toFixed(1) + " " + y.toFixed(1) + "h" + (step * .5).toFixed(1) + (i % 2 ? "V" + (y - gap / 2).toFixed(1) + "h" + (step * .5).toFixed(1) : "V" + (y + gap / 2).toFixed(1)); } }
  return out;
}
function Start(p){
  var won = p.won || {};
  return html`<div class="scr cu cu-start" data-b="cup-start"><div class="frame"><h1>${p.title || "Tournament"}</h1>
    <div class="cu-sizes">${C.SIZES.map(function(n){ var t = won[n]; return html`<button key=${n} class="cu-size" data-tap data-b=${"cup-" + n} onClick=${function(){ p.onStart(n); }}><svg viewBox="0 0 150 84" aria-hidden="true"><path d=${lines(n)} fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg><b>${n} players</b>${t && t[0] ? html`<span>Won ${t[1]} of ${t[0]}</span>` : null}</button>`; })}</div>
    <div class="drfoot"><${F().Thumb} onBack=${p.onBack}/></div></div></div>`;
}

/* the time this step has still, where there is a clock: a line that runs out under the question, and its seconds */
function Time(p){
  var d = p.desk, t = useState(0), ms = d.left ? d.left() : null; useEffect(function(){ if(!d.left) return; var i = setInterval(function(){ t[1](function(n){ return n + 1; }); }, 250); return function(){ clearInterval(i); }; }, [d]);
  if(ms == null) return null; var s = Math.ceil(ms / 1000);
  return html`<div class=${"cu-time" + (s <= 10 ? " low" : "")} data-b="cup-time" role="timer" aria-label=${s + " seconds left"}><b>${s}</b><i style=${"transform:scaleX(" + Math.min(1, ms / (d.secs() * 1000)).toFixed(3) + ")"}></i></div>`;
}
/* a question before something ends */
function Quit(p){
  return html`<div class="bellwrap" data-b=${p.b}><div class="scrim full" data-b="scrim" onClick=${p.onNo}></div><div class="sheet bell mn" role="alertdialog" aria-modal="true" aria-label=${p.title} ref=${(root.DawnUIMenu || {}).dlg}><span class="grab"></span><h2>${p.title}</h2><p>${p.text}</p>
    <div class="brow">${p.btns.map(function(b, i){ return html`<button class=${"btn" + (p.even || i < p.btns.length - 1 ? " sec" : "")} data-tap data-b=${b[0]} onClick=${b[2]}>${b[1]}</button>`; })}</div></div></div>`;
}

/* ---- the draft ---- */
var seated = function(s){ return (s.order || s.out.map(function(x, i){ return i; })).filter(function(i){ return s.out[i] !== "bye"; }); };   /* a chair nobody took (the ranked one) is nobody's */
var list = function(a){ return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; };
/* what the board asks, and the line of what was said last */
function ask(s, me, name){
  var st = C.stepOf(s), mine = C.waitingOn(s).indexOf(me) >= 0;
  if(st.k === "ban") return mine ? "Ban a hero" : "The others choose"; if(st.k === "ban-open") return "The bans";
  if(st.k === "pick") return st.seat === me ? st.take === 2 ? "Take two heroes" : "Take a hero" : name(st.seat) + " picks";
  return st.k === "choice" && mine ? "Who do you play?" : st.k === "choice" ? "You have chosen" : "Everybody has chosen";
}
function said(s, me, name){
  var st = C.stepOf(s).k, e = s.picks[s.picks.length - 1], out = C.banned(s); if(/^choice/.test(st) || /^ban/.test(st)) return "";
  /* the line in two parts: where it is too long, who it was gives way (its chair has just moved), the heroes stay (ui/cup.css "sd") */
  if(e) return [(e.seat === me ? "You" : name(e.seat)) + " took ", list(e.x.map(nameOf)) + "."].map(function(w, i){ return html`<span key=${i}>${w}</span>`; });
  return out.length ? out.length === 1 ? nameOf(out[0]) + " is banned." : out.length + " heroes are banned." : "No hero is banned.";
}
/* one chair: its name, its ban, the three places its heroes land in. It glows while a word of its is waited for */
function Chair(p){
  var s = p.s, i = p.i, me = i === p.me, h = C.holds(s, i), b = s.bans.o[i], shut = !b && s.bans.c[i] != null, st = C.stepOf(s), on = C.waitingOn(s).indexOf(i) >= 0 && !/-open$/.test(st.k), next = st.k === "pick" && st.seat === i ? st.take : 0;
  return html`<div class=${"cu-ch" + (me ? "" : " opp") + (on && (me || st.k === "pick") ? " on" : "")} data-b=${"chair-" + i} data-seat=${i} role="group" aria-label=${p.name + (h.length ? ": " + list(h.map(nameOf)) : "")}><div class="cu-hd"><span class="cu-nm">${p.name}</span>
      <i class=${"dbn" + (b && b.x ? "" : " e") + (b && b.x == null ? " none" : "") + (shut ? " shut" : "") + (on && st.k === "ban" ? " now" : "")} style=${bg(b && b.x)} role="img" aria-label=${b ? b.x ? "Banned: " + nameOf(b.x) : "Banned nobody" : shut ? "Has chosen a ban" : "A ban to come"}></i></div>
    <div class="cu-pk">${[0, 1, 2].map(function(j){ return html`<i class=${"dsl" + (h[j] ? "" : " e") + (!h[j] && j >= h.length && j < h.length + next ? " now" : "")} data-at=${"p" + i + j} style=${bg(h[j])}></i>`; })}</div></div>`;
}
function Board(p){
  var d = p.desk, s = d.state(), me = d.me, st = C.stepOf(s), step = st.k + s.picks.length, can = /-open$/.test(st.k) ? [] : C.legal(s, me), mine = can.length > 0, pg = useRef(null), was = useRef({}).current, U = F();
  var pk = useState({at: step, x: []}), sel = pk[0].at === step ? pk[0].x : [], take = st.k === "pick" ? st.take : 1, full = mine && sel.length === take, out = C.banned(s), my = C.holds(s, me), end = /^choice/.test(st.k), eye = d.eyes(), sealed = d.sealed();
  /* A TAP MARKS, and takes its mark back; where two are to be taken, a third mark takes the first one's place */
  var tap = function(h){ cue("select", {gain: .5}); pk[1]({at: step, x: sel.indexOf(h) >= 0 ? sel.filter(function(x){ return x !== h; }) : sel.concat([h]).slice(-take)}); };
  /* where there is a clock, what lies marked is said when the time is up */
  useEffect(function(){ if(d.mark) d.mark(full ? st.k === "pick" ? sel : sel[0] : undefined); }, [step, full, sel.join()]);
  var say = function(){ if(full) d.say(st.k === "pick" ? sel : sel[0]); };
  useEffect(function(){
    var q = function(x){ return pg.current && pg.current.querySelector(x); }, e = s.picks[s.picks.length - 1], fresh = was.n != null && s.picks.length === was.n + 1;
    /* the chairs change places when the order is known: each goes from where it stood */
    var at = {}; if(pg.current) Array.prototype.forEach.call(pg.current.querySelectorAll("[data-seat]"), function(c){ var r = c.getBoundingClientRect(); at[c.getAttribute("data-seat")] = r; var o = was.at && was.ord === "" && s.order ? was.at[c.getAttribute("data-seat")] : null;
      if(o && c.animate && (o.left !== r.left || o.top !== r.top) && !root.matchMedia("(prefers-reduced-motion:reduce)").matches) c.animate([{transform: "translate(" + (o.left - r.left) + "px," + (o.top - r.top) + "px)"}, {transform: "none"}], {duration: 520, easing: "cubic-bezier(.3,.1,.2,1)"}); });
    if(fresh) e.x.forEach(function(h, j){ root.DawnUIDraft.fly(pg.current, q('[data-b="cup-h-' + h + '"]'), q('[data-at="p' + e.seat + (C.holds(s, e.seat).length - e.x.length + j) + '"]')); });
    if(fresh) cue("slap", {gain: e.seat === me ? .6 : .35}); if(was.k === "ban-open" && st.k === "pick") cue("thud", {gain: .6}); if(mine && was.step !== step) cue("turn", {delayMs: fresh ? 320 : 0, gain: .7});
    was.n = s.picks.length; was.at = at; was.ord = s.order ? "x" : ""; was.k = st.k; was.step = step;
  }, [step, mine]);
  var held = {}; s.out.forEach(function(x, i){ if(i !== me) C.holds(s, i).forEach(function(h){ held[h] = (held[h] || 0) + 1; }); });
  var cols = function(k){ var r = k - s.pool.length % k; return r === k || r < 2 ? k : r; }, info = full && st.k === "pick" && sel.length === 1 ? cat().info(sel[0]) : null;
  var tile = function(h){
    var no = out.indexOf(h) >= 0, y = my.indexOf(h) >= 0, k = held[h] || 0, ok = mine && can.indexOf(h) >= 0, on = sel.indexOf(h) >= 0 || sealed === h, dim = end && sealed !== undefined && sealed !== h;
    return html`<button key=${h} class=${"dt hero" + (no ? " no" : "") + (y && !end ? " me" : "") + (on ? end && !mine ? " lit" : " sel" : "") + (dim ? " dim" : "") + (eye === h ? " eye" : "")} disabled=${!ok} aria-pressed=${on ? "true" : "false"} data-tap data-b=${"cup-h-" + h}
      aria-label=${nameOf(h) + (no ? ", banned" : "") + (y && !end ? ", yours" : "") + (k ? ", held by " + k + (k > 1 ? " others" : " other") : "")} style=${bg(h)} onClick=${function(){ tap(h); }}>${y && !end ? html`<em class="y">You</em>` : null}${k && !end ? html`<em class="o">${k}</em>` : null}<span class="dtn">${label(h)}</span></button>`; };
  var none = st.k === "ban" && (sel[0] === null || sealed === null), verb = {ban: "Ban ", pick: "Take ", choice: "Play "}[st.k];
  var word = !mine ? st.k === "pick" ? d.name(st.seat) + "\u2019s turn" : /-open$/.test(st.k) ? "Everybody has chosen" : "The others choose" : full ? sel[0] === null ? "Ban nobody" : sel.length === 2 ? "Take both" : verb + nameOf(sel[0]) : sel.length ? "One more" : take === 2 ? "Choose two heroes" : "Choose a hero";
  return html`<div class=${"scr dr-page cu cu-" + s.n} ref=${pg} data-b="cup-draft" data-step=${step} data-mine=${mine ? "1" : "0"}><div class="frame">
    <div class="cu-chairs">${seated(s).map(function(i){ return html`<${Chair} key=${i} s=${s} i=${i} me=${me} name=${d.name(i)}/>`; })}</div>
    <div class=${"dask" + (mine ? " on" : "") + (d.left ? " timed" : "")}><h1 key=${st.k}>${ask(s, me, d.name)}</h1><p class="sd" role="status" data-b="cup-said">${p.note || said(s, me, d.name)}</p>${d.left ? html`<${Time} desk=${d}/>` : null}</div>
    <div class="drbody">${end ? html`<div class="dduel"><div class="dthree" role="group" aria-label="Your three heroes">${my.map(tile)}</div></div>`
      : html`<div class="dgrid" role="group" aria-label="The heroes">${s.pool.map(tile)}<div class="dnote" style=${"--s5:" + cols(5) + ";--s9:" + cols(9)}>${/^ban/.test(st.k) ? html`<button class=${"dnone" + (none ? " sel" : "")} disabled=${!mine} aria-pressed=${none ? "true" : "false"} data-tap data-b="cup-none" onClick=${function(){ tap(null); }}>Ban nobody</button>`
          : info ? html`<p class="dinfo" data-b="cup-info">${info.type}<b>${info.life == null ? "" : info.life + " life"}</b></p>` : null}</div></div>`}</div>
    <div class="drfoot"><${U.Thumb} onBack=${p.onBack}><${root.DawnUIChannel.ChannelButton} cls=${"btn" + (full ? "" : " dis")} b="cup-say" label=${word} disabled=${!full} ms=${HOLD_MS} armKey=${step + "|" + sel.join()} onFire=${say}/></${U.Thumb}></div>
  </div></div>`;
}

/* ---- the bracket ---- */
/* one of a game's two: the hero, whose it is, and whether it goes on */
function Player(p){
  if(p.seat == null) return html`<i class="cu-p e" aria-hidden="true"></i>`;
  return html`<span class=${"cu-p" + (p.seat === p.me ? " me" : "") + (p.end ? p.won ? " won" : " out" : "")} style=${art(p.hero)}><small>${p.name}${p.here ? html`<i class="cu-here" role="img" aria-label="at the table"></i>` : null}</small><b>${one(p.hero)}</b></span>`;
}
function Game(p){
  var d = p.desk, g = d.bye ? Object.assign({}, p.g, {seats: p.g.seats.map(function(x){ return x != null && d.bye(x) ? null : x; })}) : p.g, me = d.me, on = g.seats.indexOf(me) >= 0, end = g.how != null, both = g.seats[0] != null && g.seats[1] != null, who = function(i){ return i == null ? "nobody yet" : (i === me ? "You" : d.name(i)) + " with " + nameOf(g.heroes[g.seats.indexOf(i)]); };
  var body = html`${[0, 1].map(function(j){ return html`<${Player} seat=${g.seats[j]} me=${me} hero=${g.heroes[j]} name=${g.seats[j] == null ? "" : d.name(g.seats[j])} end=${end} won=${g.win === g.seats[j]} here=${!!(p.near && p.near[g.i] && p.near[g.i][j])}/>`; })}`;
  var words = C.roundName(d.n, g.round) + ": " + who(g.seats[0]) + " against " + who(g.seats[1]) + (end ? ". " + (g.win === me ? "You" : d.name(g.win)) + " won" + (g.life ? ", " + g.life[g.seats.indexOf(g.win)] + " life to " + g.life[1 - g.seats.indexOf(g.win)] : "") : "");
  /* yours is played, or watched again; any other table is watched. One of two people is theirs alone. Whoever leads the tournament may settle what a person left: `left`, a game of my own that I got up from */
  var rule = both && g.live && p.onRule && (on ? p.left : d.watches && !d.watches(g.i));
  var act = !both ? null : rule ? function(){ p.onRule(g); } : on && !end ? p.onPlay : d.watches && !d.watches(g.i) ? null : on && !d.record(g.i) ? null : g.how === "walkover" ? null : function(){ p.onWatch(g.i); };
  var cls = "cu-g" + (on && g.live ? " mine" : "") + (g.live ? " live" : "") + (p.busy === g.i ? " busy" : "");
  return html`<div class="cu-cell" style=${"--r:" + p.r}>${act ? html`<button class=${cls} data-tap data-b=${"game-" + g.i} aria-label=${words + (rule ? ". Settle" : on && !end ? ". Play" : ". Watch")} onClick=${act}>${body}${rule ? html`<${Mark} cls="cu-eye cu-rule" d=${GAVEL}/>` : on && !end ? null : html`<${Mark} cls="cu-eye" d=${EYE}/>`}</button>` : html`<div class=${cls} data-b=${"game-" + g.i} role="img" aria-label=${words}>${body}</div>`}</div>`;
}
/* how my last game went, in the words a replay ends with (Gem, J591): the bracket says who goes on, this says how near it was */
function past(gs, me){
  var g = gs.filter(function(x){ return x.win != null && x.turn && x.life && x.seats.indexOf(me) >= 0; }).pop(); if(!g) return null;
  var a = g.seats.indexOf(me), own = g.win === me, w = own ? "You won" : /^conce/.test(g.how) ? "You conceded" : g.how === "clock" ? "You ran out of time" : "You lost";
  return w + " on turn " + g.turn + ", " + Math.max(0, g.life[a]) + " life to " + Math.max(0, g.life[1 - a]);
}
function Tree(p){
  var d = p.desk, s = d.state(), me = d.me, gs = C.bracket(s), R = C.rounds(s.n), champ = C.champion(s), jd = !!(d.judged && d.judged()), m = jd ? null : d.match(), lost = d.solo || d.ranked ? C.beaten(s, me) : null, due = d.due(), sat = !!(m && m.near && m.near[1]), st = C.stepOf(s), bz = useState(null), ask2 = useState(false), no = useState(""), was = useRef(null);
  var live = gs.filter(function(g){ return g.live && g.seats.indexOf(me) < 0; });
  var watch = function(i){ if(bz[0] != null) return; bz[1](i); no[1](""); p.onWatch(i).then(function(ok){ bz[1](null); if(!ok) no[1]("This game cannot be shown any more."); }, function(){ bz[1](null); no[1]("The replay did not arrive. Check your connection, then try again."); }); };
  useEffect(function(){ d.ahead(); }, [st.k + st.round]);
  /* a result that comes in while you look, and the end of it all, are heard */
  var done = gs.filter(function(g){ return g.how != null; }).length;
  useEffect(function(){ if(was.current != null && done > was.current) cue(champ == null ? "thud" : champ === me ? "ko" : "hit3", {gain: champ == null ? .35 : .6}); was.current = done; }, [done]);
  /* THE BELL OF THE NEXT ROUND (Gem, J556), where somebody else decides when it begins: your game is ready, or the other player has sat down */
  var call = d.solo || !m ? "" : m.ctx.i + "/" + m.ctx.n + (sat ? "+" : ""), heard = useRef(call); useEffect(function(){ if(call && call !== heard.current) cue("bell"); heard.current = call; }, [call]);
  /* a first round that is nothing but empty chairs is none (the ranked one with four) */
  var end = st.k === "done", z = d.bye && gs.every(function(g){ return g.round || g.seats.some(d.bye); }) ? 1 : 0;
  var head = champ != null ? champ === me ? "You win" : d.name(champ) + " wins" : end ? "Nobody is left" : m ? sat ? m.who + " is waiting" : m.ctx.label : C.roundName(s.n, live.length ? live[0].round : R - 1);
  var main = m ? {b: "play", t: p.saved ? "Go on" : m.ctx.n ? "Play again" : "Play", f: p.onPlay} : end || (d.ranked && lost != null) ? {b: "new", t: "New tournament", f: p.onNew} : jd ? {b: "wait", t: "Waiting for the judge"} : lost != null && !due.length ? {b: "results", t: "Show results", f: function(){ d.results(); }} : {b: "wait", t: "The others are playing"};
  var last = past(gs, me), h = champ == null ? null : gs[s.n - 2].heroes[gs[s.n - 2].seats.indexOf(champ)];
  return html`<div class=${"scr cu cu-tree cu-" + (s.n >> z) + (champ != null ? " done" + (champ === me ? " yours" : "") : "") + (ask2[0] ? " asks" : "")} data-b="cup-tree" data-round=${st.round == null ? "" : st.round}><div class="frame">
    <div class="cu-top"><div class="cu-now"><h1 role="status" data-b="cup-head">${head}</h1>${last ? html`<p class="cu-past" data-b="cup-past">${last}</p>` : null}</div>${!end ? html`<button class="cu-end" data-tap data-b="cup-end" onClick=${function(){ ask2[1](true); }}>${d.solo ? "End" : "Leave"}</button>` : null}</div>
    <div class="cu-map" style=${"--n:" + (s.n >> z) + ";--c:" + (R - z)}>${Array.from({length: R - z}).map(function(x, r0){ var r = r0 + z; return html`<div class="cu-col">${gs.filter(function(g){ return g.round === r; }).map(function(g){ return html`<${Game} key=${g.i} g=${g} r=${r0} desk=${d} busy=${bz[0]} near=${p.near} onPlay=${p.onPlay} onWatch=${watch} onRule=${p.onRule} left=${!!(p.saved && m && m.who)}/>`; })}
      ${r === R - 1 ? html`<div class=${"cu-champ" + (h ? " won" : "")} style=${art(h)} data-b="champion" role=${h ? "img" : undefined} aria-label=${h ? nameOf(h) + " won the tournament" : undefined} aria-hidden=${h ? undefined : "true"}><${Mark} d=${CUP}/></div>` : null}</div>`; })}</div>
    <div class="drfoot">${no[0] || p.note ? html`<p class="cu-no" role="status">${no[0] || p.note}</p>` : null}<${F().Thumb} onBack=${p.onBack}><button class=${"btn" + (main.f ? "" : " dis")} disabled=${!main.f} data-tap data-b=${"cup-" + main.b} onClick=${main.f}>${main.t}</button></${F().Thumb}></div>
  </div>${ask2[0] ? html`<${Quit} b="cup-ask" title=${d.solo ? "End this tournament?" : "Leave this tournament?"} text=${d.solo ? "Back keeps it for later." : p.saved && m && m.who && d.ranked ? "You lose the game you are in." : "Your place is gone, and whoever meets you goes through."} onNo=${function(){ ask2[1](false); }}
      btns=${[["cup-end-yes", d.solo ? "End it" : "Leave", p.onLeave || p.onNew], ["cup-end-no", d.solo ? "Go on" : "Stay", function(){ ask2[1](false); }]]}/>` : null}</div>`;
}

/* another table, opened like a game that was sent (ui/replay.js); false where it cannot be shown. `room`: the tournament of friends its page goes back to */
function watched(d, i, onExit, room){
  return Promise.all([d.watch(i), root.DawnUILazy.load("review", root)]).then(function(a){ var x = a[0]; if(!x) return false;
    onExit({screen: "replay", replay: {home: {rec: x.rec, res: x.res, over: x.over, seen: x.seen, me: x.me ? one(x.me) : null, steady: true, cup: room || true, tries: {}}, turn: null, span: null}}); return true; });
}

/* ---- the page ---- */
function Page(p){
  var tk = useState(0), bump = function(){ tk[1](function(n){ return n + 1; }); }, S = root.DawnUISession, st = S.pageStore(root), ref = useRef(undefined), made = useRef(0), pool = cat().list().map(function(h){ return h.k; });
  var rate = p.pace != null && +p.pace === 0 ? 0 : S.paceNow(root)(null, {t: "play"}) / 2000;
  var open = function(k){ return DK.open({keep: k, table: root.DAWN_MATCHUPS, rate: rate, env: root, cls: function(h){ return (cat().byKey(h) || {}).cls || ""; }, save: function(x){ st.set(STORE.now, x); },
    count: function(n, won){ var w = st.get(STORE.won, null) || {}, t = Array.isArray(w[n]) ? w[n] : [0, 0]; w[n] = [(t[0] | 0) + 1, (t[1] | 0) + (won ? 1 : 0)]; st.set(STORE.won, w); }}); };
  if(ref.current === undefined){ var k = DK.read(st.get(STORE.now, null), pool); ref.current = k ? open(k) : null; var e = st.get(STORE.end, null); if(e){ st.set(STORE.end, null); if(ref.current) try { ref.current.finish(e); } catch(x){} } }
  var d = ref.current;
  useEffect(function(){ if(!d) return; var off = d.on(bump); d.wake(); return function(){ off(); d.dispose(); }; }, [d]);
  if(!d) return html`<${Start} won=${st.get(STORE.won, null)} onBack=${p.onBack} onStart=${function(n){ var x = DK.fresh({n: n, seed: (p.seed || root.DawnUIApp.newSeed()) + (made.current++ ? "-" + made.current : ""), pool: pool}); st.set(STORE.now, x); ref.current = open(x); bump(); }}/>`;
  var s = d.state(); if(!s.tree) return html`<${Board} desk=${d} onBack=${p.onBack}/>`;
  /* a game that was left stands where it was left */
  var m = d.match(), sv = m && S.readSave(root), mine = sv && sv.ctx && sv.ctx.kind === "cup" && sv.ctx.id === m.ctx.id && sv.ctx.i === m.ctx.i && sv.ctx.n === m.ctx.n ? sv : null;
  return html`<${Tree} desk=${d} saved=${mine} onBack=${p.onBack} onNew=${function(){ st.set(STORE.now, null); ref.current = null; bump(); }} onPlay=${function(){ if(mine) p.onResume(mine); else p.onPlay(m); }}
    onWatch=${function(i){ return watched(d, i, p.onExit); }}/>`;
}
return {Page: Page, Start: Start, Board: Board, Tree: Tree, Quit: Quit, watched: watched, one: one, nameOf: nameOf, cue: cue, ask: ask, said: said, past: past, lines: lines, STORE: STORE};
});
