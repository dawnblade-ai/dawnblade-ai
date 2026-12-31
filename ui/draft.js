/* ============================================================
   ui/draft.js — DawnUIDraft: THE DRAFT ON A FRIENDS' TABLE (B7b, docs/MULTIPLAYER.md 4.3 and "B7b as built"). On demand, with the two-phone modules
   (ui/lazy.js, group "net"). engine/draft.js says what may be said and what it comes to, ui/nettable.js carries it; this file asks and draws.

     Board {net, name, onBack}         `net`: a surface whose `draft()` stands; `name`: the other player
     said(e, me, name) -> words        one word of the log, as a line
     ask(d, me, name) -> {q, sub, mid} what the top of the board says now
     limit(d, rope) -> ms | null       the time for the word that is owed
     mostOf(storage) -> [hero]         this player's heroes, most played first: what silence takes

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
var CALL_SAY = {"draft-first": "You ban first and pick first", "draft-second": "You have the last ban and the last pick", "play-first": "You take the first turn of the game", "play-second": "They take the first turn of the game"};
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
  var st = DR.stepOf(d), n = d.log.length, mine = DR.waitingOn(d).indexOf(me) >= 0, i;
  if(st.k === "call") return n === 0 ? {mid: ["The", "flip"], q: mine ? "You won the flip" : name + " won the flip", sub: mine ? "Take one of these four." : "They choose first."}
    : {mid: ["The", "flip"], q: mine ? "Your call" : name + " chooses", sub: mine ? "Take one of the two that are left." : "They take one of the two that are left."};
  if(st.k === "ban") return {mid: ["Ban", (n - 1) + " of 4"], q: mine ? "Ban a hero" : name + " bans", sub: mine ? "Neither of you may play it." : "Neither of you may play that hero."};
  if(st.k === "pick"){ i = DR.holds(d, st.seat).length + 1; return {mid: ["Pick", i + " of 3"], q: mine ? "Take a hero" : name + " picks", sub: mine ? (DR.mirrors(d, me) ? "You have shared one hero. Take one they do not have." : "You may share one hero with them.") : "Three each. You play one of yours."}; }
  return st.k === "choice" && mine ? {mid: ["The", "choice"], q: "Who do you play?", sub: "They see it when both of you have chosen."} : {mid: ["The", "choice"], q: "You have chosen", sub: name + " is still choosing."};
}

function Portrait(p){ var h = p.h, cat = F().catalog; return html`<i class=${"dsl" + (h ? "" : " e") + (p.now ? " now" : "")} style=${h ? "background-image:url(" + cat.art(h) + ")" : ""} role="img" aria-label=${h ? nameOf(h) : "Nobody yet"}></i>`; }
function Side(p){ var h = DR.holds(p.d, p.seat), st = DR.stepOf(p.d);
  return html`<div class=${"dsd" + (p.opp ? " opp" : "")} data-b=${p.opp ? "draft-theirs" : "draft-yours"}><span class="dnm">${p.name}</span><div class="dpk">${[0, 1, 2].map(function(i){ return html`<${Portrait} h=${h[i]} now=${st.k === "pick" && st.seat === p.seat && i === h.length}/>`; })}</div></div>`; }

function Board(p){
  var net = p.net, d = net.draft(), me = net.seat, name = p.name || "Your friend", st = DR.stepOf(d), n = d.log.length, step = st.k + n;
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
  var shows = function(){ var now = net.draft(); return [now ? now.log.length + "/" + DR.waitingOn(now).join() : "", live.current.most == null ? "" : Math.ceil((live.current.most - run.ms) / 1000), net.link(), net.stuck ? net.stuck() : "", !rk && net.owed && net.owed() > Math.max(SILENT, (most || 0) + 15000), rk && (root.DawnUIParley.judged(net, name) || {}).say].join("|"); };
  live.current.shows = shows; live.current.drawn = shows();
  var tell = function(x, auto){ var why = net.draftSay(x, auto); wh[1](!why ? "" : why === "not now" ? "That choice is not open. Choose again." : "It was not your turn to choose."); };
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
  /* the word came to you: heard as well as seen */
  useEffect(function(){ if(!mine) return; var A = root.DawnUIAudio; if(A && A.cue) A.cue("turn"); }, [step, mine]);
  var pick = function(x){ wh[1](""); pk[1]({at: step, x: x}); };
  var A = ask(d, me, name), last = d.log[n - 1], out = DR.banned(d), my = DR.holds(d, me), their = DR.holds(d, 1 - me), call = st.k === "call", end = st.k === "choice" || st.k === "open";
  var verb = {ban: "Ban", pick: "Take", choice: "Play"}[st.k], label = lost ? "In another window" : !mine ? (end ? "Waiting for " + inside(name) : name + (call ? " chooses" : "\u2019s turn")) : !chosen ? (call ? "Choose one" : "Choose a hero") : call ? CALL[sel] : sel === null ? "Ban nobody" : verb + " " + nameOf(sel);
  /* what goes on between the two phones stands where the last word did: it is what matters then */
  var note = stuck === "elsewhere" ? "This draft is open in another window. Go on there." : told ? told.say : away ? rk ? "No line to " + name + ". Your words go through the judge." : name + "\u2019s phone is away. The draft waits for it." : !rk && !mine && owed > Math.max(SILENT, (most || 0) + 15000) ? name + " is not answering. You may leave." : wh[0] || (last ? said(last, me, name) : "Two calls, four bans, three heroes each.");
  var cols = function(k){ var r = k - d.pool.length % k; return r === k || r < 2 ? k : r; };
  var tile = function(h){
    var no = out.indexOf(h) >= 0, y = my.indexOf(h) >= 0, o = their.indexOf(h) >= 0, ok = mine && can.indexOf(h) >= 0, on = sel === h, two = / Between Worlds$/.test(nameOf(h));
    return html`<button key=${h} class=${"dt hero" + (no ? " no" : "") + (y ? " me" : "") + (o ? " foe" : "") + (mine && !ok && !no && !y ? " shut" : "") + (on ? " sel" : "")} disabled=${!ok} aria-pressed=${on ? "true" : "false"} data-tap data-b=${"draft-" + h}
      aria-label=${nameOf(h) + (no ? ", banned" : "") + (y ? ", yours" : "") + (o ? ", theirs" : "") + (mine && !ok && !no && !y ? ", not open: you have shared one hero already" : "")} style=${"background-image:url(" + cat.art(h) + ")"} onClick=${function(){ pick(h); }}>${y ? html`<em class=${o ? "y yo" : "y"}>${o ? "Both" : "Yours"}</em>` : o ? html`<em class="o">Theirs</em>` : null}<span class="dtn">${two ? html`${U.firstName(nameOf(h))}<small>Between Worlds</small>` : nameOf(h)}</span></button>`; };
  var opt = function(x){ var on = sel === x; return html`<button key=${x} class=${"dopt" + (on ? " sel" : "")} disabled=${!mine} aria-pressed=${on ? "true" : "false"} data-tap data-b=${"draft-" + x} onClick=${function(){ pick(x); }}><b>${CALL[x]}</b><span>${CALL_SAY[x]}</span></button>`; };
  var opts = mine ? can : n === 0 ? DR.CALLS : DR.legal(d, 1 - me), M = root.DawnUIMenu;
  return html`<div class="scr dr-page" data-b="draft" data-step=${step} data-mine=${mine ? "1" : "0"}><div class="frame">
    <div class="dtop"><${Side} d=${d} seat=${me} name="You"/><div class="dmid"><span>${A.mid[0]}</span><b>${A.mid[1]}</b></div><${Side} d=${d} seat=${1 - me} name=${name} opp=${true}/></div>
    <div class="drail" role="img" aria-label=${n < 2 ? "Four bans and six picks to come" : (n - 2) + " of 10 bans and picks made"}>${DR.WORDS.slice(2).map(function(w, i){
      var f = DR.drafter(d), s = f == null ? null : w[1] === 0 ? f : 1 - f; return html`<i class=${(w[0] === "ban" ? "b" : "") + (s == null ? " u" : s === me ? "" : " o") + (i + 2 < n ? " d" : i + 2 === n ? " n" : "")}></i>`; })}</div>
    <div class=${"dask" + (mine ? " on" : "")}><div class="dq"><h1>${A.q}</h1><p>${A.sub}</p></div>${left == null ? null : html`<b class=${"dclock" + (left <= 5 && mine ? " low" : "") + ((away && !rk) || lost ? " still" : "")} role="timer" aria-label=${left + " seconds"} data-b="draft-clock">${left}</b>`}</div>
    <p class=${"dsaid" + (away || stuck || wh[0] ? " warn" : "")} role="status" data-b="draft-said">${note}</p>
    <div class="drbody">${call ? html`<div class="dopts" role="group" aria-label="The flip">${opts.map(opt)}</div>`
      : end ? html`<div class="dthree" role="group" aria-label="Your three heroes">${my.map(tile)}</div>`
      : html`<div class="dgrid" role="group" aria-label="The heroes">${d.pool.map(tile)}<div class="dnote" style=${"--s5:" + cols(5) + ";--s9:" + cols(9)}>${st.k === "ban" ? html`<button class=${"dnone" + (sel === null ? " sel" : "")} disabled=${!mine} aria-pressed=${sel === null ? "true" : "false"} data-tap data-b="draft-none" onClick=${function(){ pick(null); }}>Ban nobody</button>` : html`<span>Banned heroes are crossed out.</span>`}</div></div>`}</div>
    <div class="drfoot"><${U.Thumb} onBack=${function(){ setLeaving(!leaving); }}><${root.DawnUIChannel.ChannelButton} cls=${"btn" + (chosen ? "" : " dis")} b="draft-say" label=${label} disabled=${!chosen || leaving} ms=${700} armKey=${step + "|" + (chosen ? sel : "")} onFire=${function(){ if(chosen) tell(sel); }}/></${U.Thumb}></div>
  </div>${leaving ? html`<div class="bellwrap"><div class="scrim full" data-b="scrim" onClick=${function(){ setLeaving(false); }}></div><div class="sheet bell mn" role="alertdialog" aria-modal="true" aria-label="Leave the draft?" ref=${M && M.dlg}><span class="grab"></span><h2>Leave the draft?</h2><p>${rk ? "You both sat down, so the game counts. If you leave now you lose it, and " + name + " wins." : "The draft ends for both of you, and " + inside(name) + " is told that you left."}</p>
    <div class="brow"><button class="btn sec" data-tap data-b="draft-leave" onClick=${p.onBack}>Leave</button><button class="btn" data-tap data-b="draft-stay" onClick=${function(){ setLeaving(false); }}>Stay</button></div></div></div>` : null}</div>`;
}
function mostOf(env){
  try { var n = {}; root.DawnCircuit.load(env).games.forEach(function(g){ if(g && g.me) n[g.me] = (n[g.me] || 0) + 1; }); return Object.keys(n).sort(function(a, b){ return n[b] - n[a] || (a < b ? -1 : 1); }); } catch(e){ return []; }
}
return {Board: Board, said: said, ask: ask, limit: limit, mostOf: mostOf, TIMES: TIMES};
});
