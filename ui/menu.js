/* ============================================================
   CRESCENDO — ui/menu.js  ·  DawnUIMenu: F8 the menu (Sound, Speed, the game log, Coach's call, JUDGE!! report, concede) and the
   ranked table's player-name sheet. Split out of ui/flow.js at v7.40 (Alpha M7a) when flow.js reached its 60 KiB cap
   (test/ui-sync.test.js); ui/flow.js re-exports Menu and NameAsk, so callers are unchanged. Loads AFTER ui/flow.js: it borrows
   flow's icon sprite, `store` and the setting keys at render time.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIMenu = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var P = root.htmPreact || {};
var html = P.html, useState = P.useState;
var F = function(){ return root.DawnUIFlow || {}; };
function store(k, v){ return F().store(k, v); }
function Ico(p){ return F().Ico(p); }          /* flow's icon (its sprite is in the page) */
function Switch(p){ return F().Switch(p); }
/* A SHEET OVER THE PAGE IS A DIALOG (J360): `ref=${dlg}` on it takes the focus as it opens, keeps Tab inside, and gives the focus back to what had it.
   One function for every such sheet; two can stand on each other (a word in How to play over the menu), so the last one opened is the one that leaves. */
var OPEN = [];
var STOPS = 'button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';
function dlgKey(e){
  if(e.key !== "Tab") return;
  var el = e.currentTarget, all = [].filter.call(el.querySelectorAll(STOPS), function(x){ return x.offsetParent !== null; }), at = root.document.activeElement;
  if(!all.length) return void e.preventDefault();
  var first = all[0], last = all[all.length - 1];
  if(e.shiftKey ? at === first || at === el : at === last){ e.preventDefault(); (e.shiftKey ? last : first).focus(); }
}
function dlg(el){
  var d = root.document;
  if(!el){ var was = OPEN.pop(); if(was && was.isConnected && was.focus) was.focus({preventScroll: true}); return; }
  OPEN.push(d.activeElement);
  el.tabIndex = -1; el.addEventListener("keydown", dlgKey);
  Promise.resolve().then(function(){ if(el.isConnected && !el.contains(d.activeElement)) el.focus({preventScroll: true}); });   /* the library hands an element over before it stands in the page */
}
/* A SCREEN THAT TAKES THE PLACE OF ANOTHER (J373): the button that was pressed is gone, and with it the place on the page. For a keyboard alone: going forward the new
   screen takes the focus, so Tab starts at its top; going back it returns to the button the player went in by, told by its data-b. A finger or a mouse never sees it.
   `e` is every key pressed, before the page answers it (ui/fullscreen.js `holdFlow`; asked at that moment, for this file comes after the title); `off` says a match is on the table. */
var way = [];
function trail(e, off){
  var d = root.document, id = function(b){ return d.querySelector('.scr [data-b="' + b + '"]'); };
  var look = function(back, n){ if(off() || d.activeElement && d.activeElement !== d.body) return;
    var to = null; if(back){ for(var i = way.length - 1; i >= 0 && !to; i--) if((to = id(way[i]))) way.length = i; }
    var found = !!to; if(!to){ var all = d.querySelectorAll(".scr"); to = all[all.length - 1]; if(to && !to.hasAttribute("tabindex")){ to.tabIndex = -1; to.style.outline = "none"; } }
    if(to && (!back || found || n > 2)) to.focus({preventScroll: true}); };
  if(e.repeat || off() || !/^(Enter| |Escape)$/.test(e.key)) return; var on = d.activeElement; if(!on || on === d.body && e.key !== "Escape") return;
  var back = e.key === "Escape" || /^(Back|Close)$/.test(on.getAttribute("aria-label") || ""), b = on.closest && on.closest("[data-b]"), n = 0;
  if(!back && b && way[way.length - 1] !== b.dataset.b){ way.push(b.dataset.b); if(way.length > 12) way.shift(); }
  var go = function(){ if(on !== d.body && on.isConnected && d.activeElement === on) return n < 12 && again(); look(back, n); if(n < 12 && d.activeElement === d.body) again(); }, again = function(){ n++; setTimeout(go, 60 + 20 * n); };   /* a screen may still be on its way (ui/lazy.js) */
  again();
}
/* the arrow keys of a row of tabs (J374): the next one is chosen and has the focus. `onKeyDown=${tabKeys}` on the tablist */
function tabKeys(e){
  var step = {ArrowRight: 1, ArrowLeft: -1}[e.key], all = [].slice.call(e.currentTarget.querySelectorAll('[role="tab"]:not([disabled])')), i = all.indexOf(root.document.activeElement);
  var to = i < 0 ? null : step ? all[(i + step + all.length) % all.length] : e.key === "Home" ? all[0] : e.key === "End" ? all[all.length - 1] : null;
  if(!to) return; e.preventDefault(); e.stopPropagation(); to.focus(); to.click();
}
/* ============================================================
   F8 Menu (+ JUDGE!!, concede, the game log). `variant:"title"` shows only Sound, Speed and the tutorial tips.
   ============================================================ */
function Menu(p){
  var st = useState(p.view || "menu"), view = st[0], setView = st[1], ask = view === "ask", home = p.view === "ask";
  var came = P.useRef(view); if(came.current !== view) came.current = null;   /* the sheet springs up once, as the menu opens; a page inside it just changes (ui/feel.css) */
  var aud = root.DawnUIAudio, snd = useState(aud ? !aud.muted() : true), sound = snd[0], setSound = snd[1];
  var sp = useState(store(F().K_SPEED) || "standard"), speed = sp[0], setSpeed = sp[1];
  var qp = useState(store(F().K_PAY) !== "0"), quick = qp[0], setQuick = qp[1];
  /* QUICK PAY (J131, user 2026-12-20): off = an exact pitch waits for the Play button instead of playing the card on its own */
  var toggleQuick = function(){ var on = !quick; store(F().K_PAY, on ? "1" : "0"); setQuick(on); };
  /* THE PRACTICE CLOCK (B5, ui/rope.js): read as a game sits down, so the switch is always about the next one */
  var RP = root.DawnUIRope, pc = useState(!!(RP && RP.on())), timed = pc[0], setTimed = pc[1], toggleClock = function(){ RP.set(!timed); setTimed(!timed); };
  var note = useState(""), text = note[0], setText = note[1];
  var said = useState(""), msg = said[0], setMsg = said[1];
  var table = p.variant !== "title";
  /* THE MANNERS CHIP (F8): a practice table, a friendly table (two phones, a server table) or a ranked one; a ranked table has no Coach's call and no Game log */
  var net = !!(p.session && p.session.networked), ranked = !!(net && p.session.ranked && p.session.ranked());
  var manners = ranked ? "Ranked table" : net ? "Friendly table" : "Practice table";
  var toggleSound = function(){ var on = !sound; if(aud){ aud.setMuted(!on); if(on){ aud.unlock(); aud.cue("tap"); } } setSound(on); };
  var pickSpeed = function(v){ store(F().K_SPEED, v); setSpeed(v); if(p.director) p.director.speed(v); };
  /* the table hands the coach only where one may sit (a tutorial's, v9.33), with the game's own switch */
  var coachShown = !!(p.coach && p.coach.on), toggleCoach = function(){ p.coach.set(!p.coach.on); };
  /* TUTORIAL TIPS (docs/TUTORIAL.md §6): the stored switch (`dawnui.tips`), and "Show tips again" clears every seen mark */
  var TP = root.DawnUITips, tp = useState(TP ? TP.tipsOn() : true), tipsOn = tp[0], setTipsOnS = tp[1], ag = useState(false), again = ag[0], setAgain = ag[1];
  var toggleTips = function(){ var on = !tipsOn; TP.setTipsOn(on); setTipsOnS(on); if(!on && p.tips) p.tips.off(); };
  var showAgain = function(){ TP.resetSeen(); setAgain(true); };
  /* at a table only in a tutorial (beside its coach row); in the title's Settings always */
  var tipRows = function(){ return TP && (table ? !!p.tips : true) ? html`<button class="mrow" data-tap data-b="row-tips" onClick=${toggleTips}><${Ico} n="book"/><span class="t">Tutorial tips<small>A short note the first time something happens</small></span><${Switch} on=${tipsOn}/></button>
        <button class="mrow" data-tap data-b="row-tips-again" onClick=${showAgain}><${Ico} n="book"/><span class="t">Show tips again<small data-b="tips-again-note">${again ? "Every tip shows again in your next tutorial" : "Tips you have seen stay quiet"}</small></span></button>` : null; };
  /* JUDGE!! (v7.26): the report goes straight to the judge's inbox (servertable.sendReport -> the function -> 013_reports.sql) and the
     player is shown its reference. Nothing is claimed that did not happen: a failure says why in plain words and offers the file instead
     (the old path, kept whole). `kind` is optional; the note may be empty (the board is the report). */
  var kd = useState(null), kind = kd[0], setKind = kd[1];
  var sg = useState("idle"), sending = sg[0], setSending = sg[1];   /* idle | sending | sent | failed */
  var rf = useState(""), ref = rf[0], setRef = rf[1];
  var KIND_LABEL = {rules: "Rules", ai: "The AI", screen: "Screen", other: "Other"};
  /* WHAT WAS UNCLEAR (the front door, v9.22): the same sheet and the same inbox, asked of someone who has just arrived. What they tap goes in front of
     their words (the inbox's own four kinds are for faults), so a tap alone is already an answer; nothing is sent until there is one */
  var ab = useState(null), topic = ab[0], setTopic = ab[1];
  var asked = function(){ return ask ? "[UNCLEAR" + (topic ? " \u00b7 " + topic : "") + "] " + text : text; }, blank = ask && !topic && !text.trim();
  var reportOf = function(){
    var s = p.session, R = root.DawnReport, w = root;
    if(!R || (table && !s)) return null;
    /* PRE-GAME (the title's Settings): no session, so no replay and no board; the SCREEN the player is on goes instead (a layout or load bug
       needs the phone's box and the page, not a game). At a table the screen rides along too. */
    var vp = w.DawnUIBoot && w.DawnUIBoot.viewport ? w.DawnUIBoot.viewport() : null;
    var client = Object.assign({ua: (w.navigator && w.navigator.userAgent || "").slice(0, 200), dpr: w.devicePixelRatio || 1}, vp);
    var ctx = {note: asked(), kind: ask ? "other" : kind, page: "play", source: "crescendo", mySeat: s ? s.seat : null, appVer: root.APP_VER, dataVer: root.DATA_VER, hero: s && s.heroKeys && s.heroKeys[0],
      client: client, screen: {name: s ? "table" : (p.screen || "title"), w: vp && vp.w, h: vp && vp.h, band: vp && vp.band, dpr: client.dpr, sw: w.screen && w.screen.width, sh: w.screen && w.screen.height},
      replay: s && typeof s.replay === "function" ? s.replay() : null, hash: s && root.DawnWire && root.DawnWire.hash ? root.DawnWire.hash(s.state()) : null,
      events: s && typeof s.events === "function" ? s.events().map(function(e){ return {t: e.t, reason: e.reason}; }) : []};
    var st = s ? s.state() : null;
    return {R: R, rep: R.build(st, ctx), state: st, hero: ctx.hero};
  };
  var saveFile = function(){
    var b = reportOf();
    if(!b){ setMsg("The judge could not be reached."); return; }
    try {
      var blob = new Blob([JSON.stringify(b.rep, null, 2)], {type: "application/json"}), a = root.document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = b.R.filename(b.state, {hero: b.hero}); a.click();
      setMsg("Saved to your downloads. Send the file to the judge.");
    } catch(e){ setMsg("Could not save the report here."); }
  };
  var SEND_WHY = {busy: "The judge\u2019s inbox is full right now. Save the file instead, or try again later.",
    "too-big": "This game is too long to send. Save the file instead.",
    unavailable: "The judge could not be reached. Check your connection, or save the file instead."};
  /* WHAT FAILED, in words (J-send, 2026-12-19): the plain reason, then the transport's own detail (an HTTP status, "no answer in 15 s") so a
     tester can say it back; a send never sits on SENDING past REPORT_MS (the request is aborted there; the timer is the second guard) */
  var why = function(e){ var d = e && e.detail ? " (" + e.detail + ")" : ""; return (SEND_WHY[e && e.why] || SEND_WHY.unavailable) + d; };
  var REPORT_MS = 15000;
  var send = function(){
    if(sending === "sending" || blank) return;
    var b = reportOf(), ST = root.DawnServerTable;
    if(!b){ setSending("failed"); setMsg("The judge could not be reached."); return; }
    if(!ST || !ST.sendReport){ setSending("failed"); setMsg(SEND_WHY.unavailable); return; }
    setSending("sending"); setMsg("Sending\u2026");
    var rep = b.R.fit ? b.R.fit(b.rep, 190 * 1024) : b.rep;
    var settled = false, guard = root.setTimeout(function(){ if(settled) return; settled = true; setSending("failed"); setMsg(why({why: "unavailable", detail: "no answer in " + Math.round(REPORT_MS / 1000) + " s"})); }, REPORT_MS + 2000);
    ST.sendReport({transport: ST.defaultTransport(root.SERVER_TABLE), report: rep, timeoutMs: REPORT_MS}).then(function(r){
      if(settled) return; settled = true; root.clearTimeout(guard);
      setRef(r.ref); setSending("sent"); if(ask && p.onTold) p.onTold(); setMsg("Sent \u00b7 reference " + r.ref);
    }, function(e){ if(settled) return; settled = true; root.clearTimeout(guard); setSending("failed"); setMsg(why(e)); });
  };
  var another = function(){ setText(""); setKind(null); setTopic(null); setRef(""); setSending("idle"); setMsg(""); };
  /* THE JUDGE NOTICED (v7.26): what the engine itself flagged this game — the AI's refused plays, a stall, a broken-state invariant
     now — is counted on the JUDGE!! row, so a tester knows a report would carry it (the report always does: events and invariantsNow) */
  var noticed = (function(){
    var s = p.session, n = 0;
    if(!s || !table) return 0;
    try { if(typeof s.events === "function") n += s.events().filter(function(e){ return e && (e.t === "policy-refused" || e.t === "stalled"); }).length; } catch(_){}
    try { if(root.DawnInvariants && root.DawnInvariants.errors) n += root.DawnInvariants.errors(s.state()).length; } catch(_){}
    return n;
  })();
  var judgeRow = html`<button class="mrow jd" data-tap data-b="row-report" onClick=${function(){ setView("report"); }}><${Ico} n="judge"/><span class="t">JUDGE!! Report a problem${noticed ? html`<small data-b="judge-noticed">The judge noticed ${noticed === 1 ? "a problem" : noticed + " problems"} \u2014 send it</small>` : table ? null : html`<small>Something wrong on this screen? Tell the judge</small>`}</span><${Ico} n="next"/></button>`;
  /* ESCAPE (J228) steps back the way the page's own Back does: a page inside the menu to the menu, the menu to the game. It hears the key first, so nothing under it moves */
  var esc = P.useRef(null);   /* re-set on every draw: a key right behind a tap must not act on the page before */
  esc.current = function(){ if(view === "menu" || view === "full" || home || sending === "sent") p.onClose(); else setView("menu"); };
  P.useEffect(function(){
    var k = function(e){ if(e.key !== "Escape") return; e.preventDefault(); e.stopImmediatePropagation(); esc.current(); };
    root.addEventListener("keydown", k, true); return function(){ root.removeEventListener("keydown", k, true); };
  }, []);
  var head = function(t, extra){ return html`<div class="mh"><h2>${t}</h2>${extra || null}</div>`; };
  var close = html`<button class="ib dk" aria-label="Close" data-tap data-b="menu-close" onClick=${p.onClose}><${Ico} n="x"/></button>`;
  return html`<div class=${"scr f8" + (came.current ? " rise" : "")} data-b="menu"><div class="frame">
    <div class="scrim" onClick=${view === "menu" ? p.onClose : null}></div>
    ${view === "menu" ? html`<div class="sheet mn" data-b="menu-sheet" role="dialog" aria-modal="true" aria-label="Menu" ref=${dlg}>
      <div class="mh"><h2>Menu</h2><span class="chip" data-b="manners">${p.daily ? "Today\u2019s challenge" : p.again ? "Second try" : table ? manners : "Settings"}</span>${close}</div>
      <div class="mb">
        <button class="mrow" data-tap data-b="row-sound" onClick=${toggleSound}><${Ico} n="sound"/><span class="t">Sound</span><${Switch} on=${sound}/></button>
        ${root.DawnUIFull ? html`<${root.DawnUIFull.Rows} onSteps=${function(){ setView("full"); }}/>` : null}
        <div class="mrow sp"><div class="lh"><${Ico} n="speed"/><span class="t">Speed<small>Both players, the same speed</small></span></div>
          <div class="seg">${["standard", "quick", "instant"].map(function(v){ return html`<button class=${speed === v ? "on" : ""} data-tap data-b=${"speed-" + v} onClick=${function(){ pickSpeed(v); }}>${v[0].toUpperCase() + v.slice(1)}</button>`; })}</div></div>
        <button class="mrow" data-tap data-b="row-quickpay" onClick=${toggleQuick}><${Ico} n="check"/><span class="t">Quick pay<small>${quick ? "Plays the card once your pitch covers it exactly" : "You press Play after you pitch"}</small></span><${Switch} on=${quick}/></button>
        ${RP && !net ? html`<button class="mrow" data-tap data-b="row-clock" aria-pressed=${timed ? "true" : "false"} onClick=${toggleClock}><${Ico} n="clock"/><span class="t">Practice clock<small>${table && timed !== !!p.session.timer ? "Starts with your next game" : "A rope burns if you think too long. Against the AI"}</small></span><${Switch} on=${timed}/></button>` : null}
        ${root.DawnUITune ? html`<button class="mrow" data-tap data-b="row-tune" onClick=${function(){ setView("tune"); }}><${Ico} n="gear"/><span class="t">Fine-tune<small>Notices, hold times, auto pitch, auto pass</small></span><${Ico} n="next"/></button>` : null}
        ${table ? html`
          ${ranked ? null : html`<button class="mrow" data-tap data-b="row-log" onClick=${function(){ setView("log"); }}><${Ico} n="log"/><span class="t">Game log<small>Every play so far</small></span><${Ico} n="next" /></button>`}
          ${!p.coach ? null : html`<button class="mrow" data-tap data-b="row-coach" onClick=${toggleCoach}><${Ico} n="coach"/><span class="t">Coach's call<small>Says the play it would make, and why</small></span><${Switch} on=${coachShown}/></button>`}
          ${root.DawnUILearn ? html`<button class="mrow" data-tap data-b="row-rules" onClick=${function(){ setView("rules"); }}><${Ico} n="book"/><span class="t">How to play<small>A turn, the signs, every keyword</small></span><${Ico} n="next"/></button>` : null}
          ${tipRows()}
          ${p.session.takeback && p.session.takeback() ? html`<${root.DawnUITakeBack.Row} t=${p.session.takeback()} onClose=${p.onClose}/>` : null}
          ${judgeRow}
          ${p.again ? html`<button class="mrow" data-tap data-b="row-again" onClick=${p.again.back}><${Ico} n="back"/><span class="t">Back to the result<small>A second try is not kept in your record</small></span></button>` : html`<button class="mrow dg" data-tap data-b="row-concede" onClick=${function(){ setView("concede"); }}><${Ico} n="flag"/><span class="t">Concede and leave</span></button>`}` : null}
        ${table ? null : html`${tipRows()}${judgeRow}${p.onAbout ? html`<button class="mrow" data-tap data-b="row-about" onClick=${p.onAbout}><${Ico} n="heart"/><span class="t">About Dawnblade<small>What it is, and a link for a friend</small></span><${Ico} n="next"/></button>` : null}`}
        <div class="about" data-b="about"><${F().Alpha} b="alpha-menu"/><p>${F().NOTICE}</p></div>
      </div></div>` : null}
    ${view === "rules" ? html`<${root.DawnUILearn.Rules} bare=${true} onClose=${function(){ setView("menu"); }}/>` : null}
    ${view === "tune" ? html`<${root.DawnUITune.Page} director=${p.director} onBack=${function(){ setView("menu"); }} onClose=${p.onClose}/>` : null}
    ${view === "full" ? html`<${root.DawnUIFull.Steps} table=${table} net=${net} backup=${function(){ var S = root.DawnUISelect; return !!(S && root.DawnUIBackup) && S.backup() !== false; }} onClose=${p.onClose}/>` : null}
    ${view === "report" || ask ? html`<div class="sheet mn" data-b="report-sheet" role="dialog" aria-modal="true" aria-label="Report to the judge" ref=${dlg}>
      <div class="mh"><h2>${ask ? "What was unclear?" : "Report a problem"}</h2>${ask ? null : html`<span class="chip br">JUDGE!!</span>`}</div>
      <div class="rp"><p>${ask ? (sending === "sent" ? "Thank you. Every one of these is read." : table ? "Tell us in your own words, or just tap one. The game you played goes with it, so we can see what you saw. No name is attached." : "Tell us in your own words, or just tap one. No name is attached.") : sending === "sent" ? "The judge has your report. If you write to us about it, give this reference." : (table ? "Tell the judge what looked wrong. The whole board and the game so far go with your note." : "Tell the judge what looked wrong. This screen and its size go with your note.")}</p>
        ${ask ? html`<div class="seg kd tp" role="radiogroup" aria-label="What was unclear">${["What to do", "A card", "A word", "A button"].map(function(k){ return html`<button class=${topic === k ? "on" : ""} role="radio" aria-checked=${topic === k ? "true" : "false"} disabled=${sending === "sent" || sending === "sending"} data-tap data-b=${"topic-" + k.split(" ").pop()} onClick=${function(){ setTopic(topic === k ? null : k); }}>${k}</button>`; })}</div>` : html`<div class="seg kd" role="radiogroup" aria-label="What kind of problem">${["rules", "ai", "screen", "other"].map(function(k){ return html`<button class=${kind === k ? "on" : ""} role="radio" aria-checked=${kind === k ? "true" : "false"} disabled=${sending === "sent" || sending === "sending"} data-tap data-b=${"kind-" + k} onClick=${function(){ setKind(kind === k ? null : k); }}>${KIND_LABEL[k]}</button>`; })}</div>`}
        <textarea class="ta" data-b="note" style="font-size:16px;width:100%;color:inherit" maxlength="2000" readonly=${sending === "sent" || sending === "sending"} placeholder=${ask ? "I did not understand\u2026" : "What looked wrong?"} value=${text} onInput=${function(e){ setText(e.target.value); }} onFocus=${function(e){ var t = e.target; root.setTimeout(function(){ t.scrollIntoView({block: "nearest"}); }, 350); }}></textarea>
        <div class="meta"><span class=${"lab" + (sending === "sent" ? " ok" : sending === "failed" ? " bad" : "")} data-b="report-msg" role="status">${msg || (ask ? "" : table ? "The board is attached" : "The screen is attached")}</span></div></div>
      ${sending === "sent" ? html`<div class="foot" style="display:flex;gap:10px;padding:14px 10px 14px"><button class="btn sec" data-tap data-b="report-another" onClick=${another}>Another</button><button class="btn" style="flex:1" data-tap data-b="report-done" onClick=${p.onClose}>${table && !ask ? "Back to the game" : "Done"}</button></div>`
        : sending === "failed" ? html`<div class="foot" style="display:flex;gap:10px;padding:14px 10px 14px;align-items:center"><button class="ib dk" aria-label="Back" data-tap data-b="menu-back" onClick=${function(){ if(home) p.onClose(); else setView("menu"); }}><${Ico} n="back"/></button><button class="btn sec" data-tap data-b="report-retry" onClick=${send}>Try again</button><button class="btn" style="flex:1" data-tap data-b="report-save" onClick=${saveFile}>Save the file</button></div>`
        : html`<div class="foot" style="display:flex;gap:10px;padding:14px 10px 14px"><button class="btn sec" data-tap data-b="report-cancel" onClick=${function(){ if(home) p.onClose(); else setView("menu"); }}>Cancel</button><button class=${"btn" + (sending === "sending" || blank ? " dis" : "")} style="flex:1" disabled=${sending === "sending" || blank} data-tap data-b="report-send" onClick=${send}>${sending === "sending" ? "Sending\u2026" : ask ? "Send" : "Send to the judge"}</button></div>`}</div>` : null}
    ${view === "concede" ? html`<div class="sheet mn" data-b="concede-sheet" role="dialog" aria-modal="true" aria-label="Concede" ref=${dlg}>
      <div class="mh"><h2>Concede this game?</h2></div>
      <div class="cf"><p>${p.daily ? html`Your opponent wins. <b>This counts as today\u2019s official try.</b>` : "Your opponent wins and you leave the table. At a ranked table this counts as a loss."}</p></div>
      <div class="foot" style="display:flex;flex-direction:column;gap:12px;padding:18px 10px 14px"><button class="btn" data-tap data-b="keep" onClick=${function(){ setView("menu"); }}>Keep playing</button>
        <${root.DawnUIChannel.ChannelButton} cls="btn sec dng w100" b="concede" label="Concede" fixed=${true} ms=${1000} armKey="c" onFire=${p.onConcede}/></div></div>` : null}
    ${view === "log" ? html`<div class="sheet mn" data-b="log-sheet" role="dialog" aria-modal="true" aria-label="The game log" ref=${dlg}>
      <div class="mh"><h2>Game log</h2></div>
      <div class="rp" style="max-height:340px;overflow-y:auto;touch-action:pan-y">${(p.log || []).slice().reverse().map(function(l){ return html`<p style="margin:0 0 6px;font:var(--t-small)"><b>${l.head}</b> ${l.sub}</p>`; })}${(p.log || []).length ? null : html`<p>Nothing has happened yet.</p>`}</div>
      <div class="foot" style="display:flex;gap:10px;padding:14px 10px 14px;align-items:center"><button class="ib dk" aria-label="Back" data-tap data-b="menu-back" onClick=${function(){ setView("menu"); }}><${Ico} n="back"/></button><button class="btn sec" style="flex:1" data-tap data-b="log-close" onClick=${p.onClose}>Back to the game</button></div></div>` : null}
  </div></div>`;
}

/* A RANKED TABLE NEEDS A PLAYER NAME (the classic page's rule: "ranked-name"). CRESCENDO has no "Playing as" sheet, so the one place that asks is here, a sheet over F3
   when Ranked is chosen and this phone has no name. The referee is the validator (ST.setName rejects `.why` name|name-taken|identity|unavailable); the words are the classic's. */
var NAME_WHY = {short: "A name needs at least 3 characters.", long: "A name can be at most 16 characters.", chars: "Use letters, numbers and single spaces \u2014 no symbols or emoji.",
  space: "No space at the start or the end, and one space at most between words.", reserved: "That name is set aside \u2014 pick another.", type: "Type a name first."};
function nameWords(e){
  if(!e) return "The name could not be saved just now. Try again.";
  if(e.why === "name") return NAME_WHY[e.reason] || NAME_WHY.chars;
  if(e.why === "name-taken") return "Another player already has that name \u2014 pick another.";
  if(e.why === "identity") return "The server did not accept this device\u2019s sign-in just now. Try again in a moment.";
  return "The server is not answering right now. Check your connection and try again.";
}
function NameAsk(p){
  var d = useState(p.initial || ""), draft = d[0], setDraft = d[1], er = useState(""), err = er[0], setErr = er[1], bz = useState(false), busy = bz[0], setBusy = bz[1];
  var save = function(){
    if(busy) return;
    var t = draft.trim().replace(/ +/g, " ");
    if(!t){ setErr(NAME_WHY.type); return; }
    setErr(""); setBusy(true);
    p.onSave(t).then(null, function(e){ setBusy(false); setErr(nameWords(e)); });
  };
  return html`<div class="scr f8" data-b="name-ask"><div class="frame">
    <div class="scrim" onClick=${p.onCancel}></div>
    <div class="sheet mn" data-b="name-sheet" role="dialog" aria-modal="true" aria-label="Your player name" ref=${dlg}>
      <div class="mh"><h2>Player name</h2><span class="chip br">Ranked</span></div>
      <div class="rp"><p>A ranked table needs a name for both players. It stands on the ladder, and everyone starts at 1200. The ladder still takes 3 to 16 letters and numbers (your name elsewhere can be anything up to 24).</p>
        <input class="ta" data-b="name-input" style="height:52px;font-size:16px" maxlength="16" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Choose a player name" value=${draft} onInput=${function(e){ setDraft(e.target.value); }}/>
        <div class="meta"><span class="lab" data-b="name-msg" style=${err ? "color:var(--refused)" : ""}>${err || "3 to 16 letters and numbers"}</span></div></div>
      <div class="foot" style="display:flex;gap:10px;padding:14px 10px 14px"><button class="btn sec" data-tap data-b="name-cancel" onClick=${p.onCancel}>Not now</button><button class=${"btn" + (busy ? " dis" : "")} style="flex:1" disabled=${busy} data-tap data-b="name-save" onClick=${save}>Save and find a match</button></div>
    </div></div></div>`;
}

return {Menu: Menu, NameAsk: NameAsk, nameWords: nameWords, dlg: dlg, trail: trail, tabKeys: tabKeys};
});
