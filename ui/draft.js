/* ============================================================
   ui/draft.js — DawnUIDraft: THE DRAFT BOARD (B7b, B8; docs/MULTIPLAYER.md 4.3). On demand (ui/lazy.js, groups "net" and "draft"). engine/draft.js says what may be
   said and what it comes to; ui/nettable.js carries it between two phones, ui/solo.js plays the other chair; this file asks and draws.

     Board {net, name, label, onBack}  `net`: a surface whose `draft()` stands; `name`: the other player, `label`: the same over their side, where it is shorter
     said(e, me, name) -> words        one word of the log, as a line
     ask(d, me, name) -> words         what the board says now
     limit(d, rope) -> ms | null       the time for the word that is owed
     mostOf(storage) -> [hero]         this player's heroes, most played first: what silence takes
     fly(page, from, to)               a hero on its way to the chair that took it (the tournament's board asks for it too)

   THE TEN MARKS ARE THE TEN PLACES (B8): each side has its two bans and its three heroes, the place that is being filled glows in its owner's color, and what
   was said is seen where it went: a hero flies to the side that took it, a banned one is struck out. So no line explains the order (user, 2026-12-28).
   The headline comes in anew when the bans are over and when the choice begins (J544: the one step that had to be read twice).
   TWO TOUCHES: a tap marks, a hold says it. Nothing said can be taken back, so nothing is said by a tap.
   THE CLOCK (B7b) is this page's own and an honest one: it runs only while the board is in front and the other phone is there, and at its end this phone says
   the hero that is marked, or else what silence means (`defaultFor`), as a word said by the clock (`auto`). A phone that was put away costs nobody the draft.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root, require("../engine/draft.js"));
  else root.DawnUIDraft = factory(root, root.DawnDraft);
})(typeof self !== "undefined" ? self : this, function(root, DR){

var P = root.htmPreact || {}, html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef;
var F = function(){ return root.DawnUIFlow; }, nameOf = function(k){ return F() ? F().fullName(k) : k; };
/* seconds for a word, by the table's own rule for a turn. The choice: ten (RULING, user, 2026-12-03); the rest **CEO** */
var TIMES = {normal: {call: 15, ban: 30, pick: 30, choice: 10}, slow: {call: 25, ban: 45, pick: 45, choice: 20}, fast: {call: 10, ban: 20, pick: 20, choice: 8}};
var BEAT = 200, SILENT = 45000;
var CALL = {"draft-first": "Draft first", "draft-second": "Draft second", "play-first": "Play first", "play-second": "Play second"};
/* ONE FLIP, TWO QUESTIONS, one at a time: the winner is asked about the game, then the other one about the draft (engine/draft.js) */
var ROWS = [["The game", [["play-first", "First", "The first turn"], ["play-second", "Second", "The second turn"]]], ["The draft", [["draft-first", "First", "First ban, first pick"], ["draft-second", "Second", "Last ban, last pick"]]]];
/* the friend who gave no name, in the middle of a sentence */
var inside = function(n){ return n === "Your friend" ? "your friend" : n; };
function limit(d, rope){ var t = TIMES[rope], k = DR.stepOf(d).k; return t && t[k] ? t[k] * 1000 : null; }

function said(e, me, name){
  var mine = e.seat === me, who = mine ? "You" : name, late = e.auto ? (mine ? "Your time was up. " : name + "\u2019s time was up. ") : "", x = e.x;
  if(e.k === "call"){ var v = CALL[x].toLowerCase(); return late + who + " " + (mine ? v : v.replace(/^(draft|play)/, "$1s")) + "."; }
  if(e.k === "ban") return late + who + " banned " + (x == null ? "nobody" : nameOf(x)) + ".";
  return late + who + " took " + nameOf(x) + ".";
}
function ask(d, me, name){
  var st = DR.stepOf(d), mine = DR.waitingOn(d).indexOf(me) >= 0;
  if(st.k === "call") return d.log.length ? (mine ? "Your call" : name + " chooses") : (mine ? "You" : name) + " won the flip";
  if(st.k === "ban") return mine ? "Ban a hero" : name + " bans";
  if(st.k === "pick") return mine ? "Take a hero" : name + " picks";
  return st.k === "choice" ? mine ? "Who do you play?" : "You have chosen" : d.open[me] && d.open[1 - me] ? nameOf(d.open[me]) + " against " + nameOf(d.open[1 - me]) : "Both have chosen";
}

/* one of a side's five places: a hero, nobody yet, or a ban let go. `now`: the word that is being waited for goes here */
function Place(p){ var h = p.h, cat = F().catalog; return html`<i class=${(p.ban ? "dbn" : "dsl") + (h ? "" : " e") + (p.none ? " none" : "") + (p.now ? " now" : "")} data-at=${p.at} style=${h ? "background-image:url(" + cat.art(h) + ")" : ""} role="img" aria-label=${h ? (p.ban ? "Banned: " : "") + nameOf(h) : p.none ? "Banned nobody" : p.ban ? "A ban to come" : "A hero to come"}></i>`; }
function Side(p){ var h = DR.holds(p.d, p.seat), b = p.d.log.filter(function(e){ return e.k === "ban" && e.seat === p.seat; }), st = DR.stepOf(p.d), own = st.seat === p.seat;
  return html`<div class=${"dsd" + (p.opp ? " opp" : "") + (p.right ? " r" : "")} data-b=${p.opp ? "draft-theirs" : "draft-yours"}><div class="dhd"><span class="dwho"><span class="dnm">${p.name}</span>${p.place || p.rate ? html`<span class="dpl">${p.place ? html`<b>${p.place}</b>` : null}${p.rate ? html`<i aria-label=${"Rating: " + p.rate}>${p.rate}</i>` : null}</span>` : null}</span><span class="dbs">${[0, 1].map(function(i){ return html`<${Place} ban=${true} at=${"b" + p.seat + i} h=${b[i] && b[i].x} none=${!!b[i] && b[i].x == null} now=${st.k === "ban" && own && i === b.length}/>`; })}</span></div>
    <div class="dpk">${[0, 1, 2].map(function(i){ return html`<${Place} at=${"p" + p.seat + i} h=${h[i]} now=${st.k === "pick" && own && i === h.length}/>`; })}</div></div>`; }
/* LEFT IS WHO GOES FIRST (RULING, user, 2027-01-02): color says who, the side says when. Until the flip's winner has chosen you stand on the left; the moment they
   have, both sides take their places (ui/paint.js `cross`), and the table keeps them (ui/arena.js) */
/* A HERO FLIES TO THE SIDE THAT TOOK IT: a picture of the tile, over everything, that takes no tap and is gone when it lands. Nothing waits for it */
function fly(page, from, to){
  try {
    if(!page || !from || !to || !from.animate || root.matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    var o = page.getBoundingClientRect(), a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), g = root.document.createElement("i"); if(!a.width || !b.width) return;
    g.className = "dfly"; g.setAttribute("aria-hidden", "true"); g.style.cssText = "left:" + (a.left - o.left) + "px;top:" + (a.top - o.top) + "px;width:" + a.width + "px;height:" + a.height + "px;background-image:" + root.getComputedStyle(from).backgroundImage;
    page.appendChild(g); var x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2, k = b.width / a.width;
    var run = g.animate([{transform: "none", opacity: 1}, {transform: "translate(" + x * .12 + "px," + (y * .12 - 10) + "px) scale(1.12)", opacity: 1, offset: .3}, {transform: "translate(" + x + "px," + y + "px) scale(" + k + ")", opacity: .5}], {duration: 460, easing: "cubic-bezier(.3,.1,.2,1)"});
    var off = function(){ if(g.parentNode) g.parentNode.removeChild(g); }; run.onfinish = run.oncancel = off; root.setTimeout(off, 900);
  } catch(e){}
}

function Board(p){
  var net = p.net, d = net.draft(), me = net.seat, name = p.name || "Your friend", pg = useRef(null), sealed = useRef(null), st = DR.stepOf(d), n = d.log.length, step = st.k + n;
  var tk = useState(0), pk = useState({at: step, x: undefined}), lv = useState(false), wh = useState("");
  var stuck = net.stuck ? net.stuck() : null, lost = stuck === "elsewhere";   /* another window of this phone holds the draft: this one says nothing more, by hand or by its clock (J387) */
  var leaving = lv[0], setLeaving = lv[1], sel = pk[0].at === step ? pk[0].x : undefined, can = st.k === "open" || lost ? [] : DR.legal(d, me), mine = can.length > 0, chosen = sel !== undefined && can.indexOf(sel) >= 0;
  var rules = net.rules() || {}, most = limit(d, rules.rope), run = useRef({at: null, ms: 0, last: 0}).current, U = F(), cat = U.catalog, own = useRef(null); if(!own.current) own.current = mostOf();
  if(run.at !== step){ run.at = step; run.ms = 0; run.last = Date.now(); }
  /* A RANKED DRAFT (B7c, ui/parley.js): its clock is the judge's, which runs whatever this page is doing, and leaving costs the game */
  var rk = net.counts && net.counts(), told = rk && root.DawnUIParley.judged(net, name); 
  var judged = rk && DR.waitingOn(d).indexOf(me) >= 0; if(judged) run.ms = net.table().spent();
  var away = net.link() !== "connected", owed = net.owed ? net.owed() : 0, left = most == null ? null : Math.max(0, Math.ceil((most - run.ms) / 1000));
  var live = useRef({}); live.current = {d: d, mine: mine, most: most, sel: chosen ? sel : undefined, away: away, step: step, lost: lost, judged: judged};
  /* all of the board that moves by itself: it is drawn again when one of these does, not at every beat (J389) */
  var shows = function(){ var now = net.draft(); return [now ? now.log.length + "/" + DR.waitingOn(now).join() : "", live.current.most == null ? "" : Math.ceil((live.current.most - run.ms) / 1000), net.link(), net.stuck ? net.stuck() : "", !rk && net.owed && net.owed() > Math.max(SILENT, (most || 0) + 15000), rk && (root.DawnUIParley.judged(net, name) || {}).say, net.eyes ? net.eyes() : ""].join("|"); };
  live.current.shows = shows; live.current.drawn = shows();
  var tell = function(x, auto){ if(st.k === "choice") sealed.current = x; var why = net.draftSay(x, auto); wh[1](!why ? "" : why === "not now" ? "That choice is not open. Choose again." : "It was not your turn to choose."); };
  useEffect(function(){
    var t = root.setInterval(function(){
      var L = live.current, now = Date.now(), gone = now - run.last; run.last = now;
      /* a beat that comes late is a page that slept: that time is nobody's */
      if(L.judged && net.table()) run.ms = net.table().spent(); else if((!L.away || rk) && !L.lost && !(root.document && root.document.hidden)) run.ms += Math.min(gone, 4 * BEAT);
      if(L.mine && L.most != null && run.ms >= L.most && run.at === L.step){ run.ms = 0; return tell(L.sel !== undefined ? L.sel : DR.defaultFor(L.d, me, own.current), true); }
      if(L.shows() !== L.drawn) tk[1](function(i){ return i + 1; });
    }, BEAT);
    return function(){ root.clearInterval(t); };
  }, []);
  /* what was said is heard and seen where it went, and then that it is your turn */
  var heard = useRef(n);
  useEffect(function(){
    var A = root.DawnUIAudio, cue = function(k, o){ if(A && A.cue) A.cue(k, o); }, e = n === heard.current + 1 ? d.log[n - 1] : null, q = function(s){ return pg.current && pg.current.querySelector(s); }; heard.current = n;
    if(e && e.k === "pick") fly(pg.current, q('[data-b="draft-' + e.x + '"]'), q('[data-at="p' + e.seat + (DR.holds(d, e.seat).length - 1) + '"]'));
    if(e && e.k !== "call") cue(e.k === "pick" ? "slap" : e.x == null ? "tap" : "thud", {gain: .6}); if(st.k === "done") cue("hit3", {gain: .6});
    if(mine) cue("turn", {delayMs: e ? 320 : 0});
  }, [step, mine]);
  var first = DR.starter(d), left0 = first == null ? me : first, stood = useRef(left0); P.useLayoutEffect(function(){ if(stood.current !== left0){ stood.current = left0; var e = pg.current ? pg.current.querySelectorAll(".dtop>.dsd") : []; root.DawnUIPaint.cross(e[0], e[1]); } }, [left0]);
  var rates = net.rates ? net.rates() : null, side = function(seat, right){ return html`<${Side} key=${"s" + seat} d=${d} seat=${seat} name=${seat === me ? "You" : p.label || name} opp=${seat !== me} right=${right} place=${first == null ? "" : first === seat ? "1st" : "2nd"} rate=${rates && rates[seat] != null ? String(rates[seat]) : ""}/>`; };
  var pick = function(x){ wh[1](""); pk[1]({at: step, x: x}); };
  var last = d.log[n - 1], out = DR.banned(d), my = DR.holds(d, me), their = DR.holds(d, 1 - me), call = st.k === "call", end = st.k !== "call" && st.k !== "ban" && st.k !== "pick", eye = net.eyes ? net.eyes() : null;
  var verb = {ban: "Ban", pick: "Take", choice: "Play"}[st.k], label = lost ? "In another window" : st.k === "done" ? "Both have chosen" : !mine ? (st.k === "open" ? "Both have chosen" : end ? "Waiting for " + inside(name) : name + (call ? " chooses" : "\u2019s turn")) : !chosen ? (call ? "Choose one" : "Choose a hero") : call ? CALL[sel] : sel === null ? "Ban nobody" : verb + " " + nameOf(sel);
  /* what goes on between the two phones stands where the last word did: it is what matters then */
  var note = stuck === "elsewhere" ? "This draft is open in another window. Go on there." : told ? told.say : away ? rk ? "No line to " + name + ". Your words go through the judge." : name + "\u2019s phone is away. The draft waits for it." : !rk && !mine && owed > Math.max(SILENT, (most || 0) + 15000) ? name + " is not answering. You may leave." : wh[0] || (last && !end ? said(last, me, name) : end && !mine && st.k === "choice" ? name + " is still choosing." : "");
  var label2 = function(h){ return / Between Worlds$/.test(nameOf(h)) ? html`${U.firstName(nameOf(h))}<small>Between Worlds</small>` : nameOf(h); };
  var cols = function(k){ var r = k - d.pool.length % k; return r === k || r < 2 ? k : r; };
  /* the secret choice: what this phone has said, and once both are open, the two of them */
  var shown = function(h, seat){ var x = d.open[seat] || (seat === me && end && !mine ? sealed.current : null); return !end || !x ? "" : x === h ? " lit" : " dim"; };
  var info = chosen && sel && st.k === "pick" ? cat.info(sel) : null;
  var tile = function(h){
    var no = out.indexOf(h) >= 0, y = my.indexOf(h) >= 0, o = their.indexOf(h) >= 0, ok = mine && can.indexOf(h) >= 0, on = sel === h;
    return html`<button key=${h} class=${"dt hero" + (no ? " no" : "") + (y ? " me" : "") + (o && !end ? " foe" : "") + (mine && !ok && !no && !y ? " shut" : "") + (on ? " sel" : "") + (eye === h ? " eye" : "") + shown(h, me)} disabled=${!ok} aria-pressed=${on ? "true" : "false"} data-tap data-b=${"draft-" + h}
      aria-label=${nameOf(h) + (no ? ", banned" : "") + (y ? ", yours" : "") + (o ? ", theirs" : "") + (mine && !ok && !no && !y ? ", not open: you have shared one hero already" : "")} style=${"background-image:url(" + cat.art(h) + ")"} onClick=${function(){ pick(h); }}>${end ? null : y ? html`<em class=${o ? "y yo" : "y"}>${o ? "Both" : "Yours"}</em>` : o ? html`<em class="o">Theirs</em>` : null}<span class="dtn">${label2(h)}</span></button>`; };
  var opt = function(o){ var x = o[0], on = sel === x, ok = mine && can.indexOf(x) >= 0;
    return html`<button key=${x} class=${"dopt" + (on ? " sel" : "")} disabled=${!ok} aria-pressed=${on ? "true" : "false"} aria-label=${CALL[x] + ". " + o[2]} data-tap data-b=${"draft-" + x} onClick=${function(){ pick(x); }}><b>${o[1]}</b><span>${o[2]}</span></button>`; };
  var M = root.DawnUIMenu;
  return html`<div class=${"scr dr-page" + (end ? " end" : "")} ref=${pg} data-b="draft" data-step=${step} data-mine=${mine ? "1" : "0"}><div class="frame">
    <div class="dtop">${side(left0, false)}${left == null ? html`<b class="dvs" aria-hidden="true">vs</b>` : html`<b class=${"dclock" + (mine ? " on" : "") + (left <= 5 && mine ? " low" : "") + ((away && !rk) || lost ? " still" : "")} role="timer" aria-label=${left + " seconds"} data-b="draft-clock">${left}</b>`}${side(1 - left0, true)}</div>
    <div class=${"dask" + (mine ? " on" : "")}><h1 key=${st.k}>${ask(d, me, name)}</h1><p class=${away || stuck || wh[0] ? "warn" : ""} role="status" data-b="draft-said">${note}</p></div>
    <div class="drbody">${call ? html`<div class="dopts"><i class=${"dcoin " + (d.winner === me ? "you" : "opp")} aria-hidden="true"></i><div class="drow" key=${n} role="group" aria-label=${ROWS[n][0]}><h2>${ROWS[n][0]}</h2>${ROWS[n][1].map(opt)}</div></div>`
      : end ? html`<div class="dduel"><div class="dthree opp" role="group" aria-label=${"The heroes of " + inside(name)}>${their.map(function(h){ return html`<div key=${h} class=${"dt hero foe" + shown(h, 1 - me)} role="img" aria-label=${nameOf(h)} data-b=${"foe-" + h} style=${"background-image:url(" + cat.art(h) + ")"}><span class="dtn">${label2(h)}</span></div>`; })}</div>
          <div class="dthree" role="group" aria-label="Your three heroes">${my.map(tile)}</div></div>`
      : html`<div class="dgrid" role="group" aria-label="The heroes">${d.pool.map(tile)}<div class="dnote" style=${"--s5:" + cols(5) + ";--s9:" + cols(9)}>${st.k === "ban" ? html`<button class=${"dnone" + (sel === null ? " sel" : "")} disabled=${!mine} aria-pressed=${sel === null ? "true" : "false"} data-tap data-b="draft-none" onClick=${function(){ pick(null); }}>Ban nobody</button>`
          : info ? html`<p class="dinfo" data-b="draft-info">${info.type}<b>${info.life == null ? "" : info.life + " life"}</b></p>` : null}</div></div>`}</div>
    <div class="drfoot"><${U.Thumb} onBack=${function(){ setLeaving(!leaving); }}><${root.DawnUIChannel.ChannelButton} cls=${"btn" + (chosen ? "" : " dis")} b="draft-say" label=${label} disabled=${!chosen || leaving} ms=${700} armKey=${step + "|" + (chosen ? sel : "")} onFire=${function(){ if(chosen) tell(sel); }}/></${U.Thumb}></div>
  </div>${leaving ? html`<div class="bellwrap"><div class="scrim full" data-b="scrim" onClick=${function(){ setLeaving(false); }}></div><div class="sheet bell mn" role="alertdialog" aria-modal="true" aria-label="Leave the draft?" ref=${M && M.dlg}><span class="grab"></span><h2>Leave the draft?</h2><p>${rk ? "You both sat down, so the game counts. If you leave now you lose it, and " + name + " wins." : net.solo ? "Nothing of it is kept." : "The draft ends for both of you, and " + inside(name) + " is told that you left."}</p>
    <div class="brow"><button class="btn sec" data-tap data-b="draft-leave" onClick=${p.onBack}>Leave</button><button class="btn" data-tap data-b="draft-stay" onClick=${function(){ setLeaving(false); }}>Stay</button></div></div></div>` : null}</div>`;
}
function mostOf(storage){
  try { var n = {}; root.DawnCircuit.load(storage).games.forEach(function(g){ if(g && g.me) n[g.me] = (n[g.me] || 0) + 1; }); return Object.keys(n).sort(function(a, b){ return n[b] - n[a] || (a < b ? -1 : 1); }); } catch(e){ return []; }
}
return {Board: Board, said: said, ask: ask, limit: limit, mostOf: mostOf, fly: fly, TIMES: TIMES};
});
