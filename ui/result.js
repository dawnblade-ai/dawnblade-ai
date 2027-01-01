/* ============================================================
   CRESCENDO — ui/result.js  ·  DawnUIResult: F7 the end of a game (split out of ui/flow.js at v9.12, V8; ui/result.css draws it).
   1. THE KO FRAME. The word is always DAWNBREAK (a standing user default); what tells the outcome apart at a glance is the LIGHT and the
      FACE behind it: you win = your hero, the sun up behind the word, gold; you fall = the hero that beat you, no sun, the word in cold
      steel; a draw = both heroes, split along the sit-down's seam, the word in dull brass. The same picture language as F4.
   2. THE RESULT SHEET. One column that shares the height out: the paper (ui/pad.js, its life line first) takes what the plate, the "one
      more" line and the buttons leave, so nothing lies over anything at any height.
   Loads AFTER ui/flow.js: it borrows flow's icons and the hero catalog at render time.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIResult = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var P = root.htmPreact || {};
var html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef;
var F = function(){ return root.DawnUIFlow || {}; };
var PAD = function(){ return root.DawnUIPad; };
function Ico(p){ return F().Ico(p); }

/* whose faces stand behind the word: win = yours, fell = theirs, draw = both (hero keys -> the picture's layers; a key we do not know draws none) */
function skyFaces(kind, heroes){
  var h = heroes || [], me = h[0], them = h[1];
  return (kind === "win" ? [["me", me]] : kind === "draw" ? [["foe", them], ["me", me]] : [["foe", them]]).filter(function(x){ return !!x[1]; });
}
/* how it ended, for the ear (ui/audio.js): the rising dawn is the winner's alone */
function endCue(kind){ return kind === "win" ? "ko" : kind === "draw" ? "drawn" : "fell"; }
function Sky(p){
  var C = F().catalog, fs = skyFaces(p.kind, p.heroes);
  return html`<div class=${"sky " + p.kind} ref=${p.innerRef} data-b="sky" aria-hidden="true" style=${p.hidden ? "opacity:0" : ""}>
    ${fs.map(function(x){ var a = C && C.art(x[1]); return html`<i class=${"face " + x[0]} data-hero=${x[1]} style=${a ? "background-image:url('" + a + "')" : ""}></i>`; })}
    <i class="dusk"></i>${p.kind === "win" ? html`<i class="sunup"></i>` : null}${p.kind === "draw" ? html`<i class="seamline"></i>` : null}</div>`;
}

/* is this one of the first ASKS finished games on this device? Counted as it is shown; "told" (the note was sent) ends it */
var K_ASK = "dawnui.asked", ASKS = 3;
function askNow(env){
  try { var v = env.localStorage.getItem(K_ASK); if(v === "told" || +v >= ASKS) return false; env.localStorage.setItem(K_ASK, String((+v || 0) + 1)); return true; } catch(e){ return false; }
}
function told(env){ try { env.localStorage.setItem(K_ASK, "told"); } catch(e){} }

/* ============================================================
   F7 The result: the KO frame (the word DAWN / BREAK, split by the blade), then the result pad
   ============================================================ */
/* the whole screen is one button: Enter and Space press it too (J588) */
function takes(el){ if(el) Promise.resolve().then(function(){ if(el.isConnected) el.focus({preventScroll: true}); }); }
function Result(p){
  /* `back`: a finished game laid out again after a second try (W4): its sheet and its Look back, no second dawn */
  var st = useState(p.back ? "pad" : p.conceded ? "frame" : "ko"), phase = st[0], setPhase = st[1];
  var ready = useState(false), tapReady = ready[0], setReady = ready[1];
  var ns = useState(null), note = ns[0], setNote = ns[1];   /* the sideboard guide's note sheet (M8): null = closed */
  var rs = useState(!!(p.back && root.DawnUILook)), lk = rs[0], setLk = rs[1];   /* LOOK BACK (A1, ui/look.js) */
  /* V7: no game has been played on a first visit, so its files come when it is asked for (ui/lazy.js, group "review") */
  var hasLk = p.look && (root.DawnUILook || root.DawnUILazy && root.DawnUILazy.can("review"));
  var openLk = function(){ if(root.DawnUILook) return setLk(true); root.DawnUILazy.load("review", root).then(function(){ setLk(true); }, function(){ setLk("fail"); }); };
  /* THE FRONT DOOR (v9.22): someone's first three finished games ask what was unclear, in the place of the line "One more?"; told once, it is never asked again */
  var as = useState(function(){ return !!p.onAsk && askNow(root); }), asks = as[0], setAsks = as[1];
  var sky = useRef(null), veil = useRef(null), word = useRef(null), blade = useRef(null), dim = useRef(null);
  var me = p.winner === 0, loser = p.winner === 0 ? 1 : 0;
  useEffect(function(){
    var d = p.director, t = null;
    if(phase === "ko" && d){
      /* the game is over and its state is true: whatever the table's announcements still have queued lands now (no motion),
         so the KO is never told behind a long queue (an unpaced AI finishes a game in one tick) */
      var cancelled = false;
      /* all but the lethal blow (V3, ui/strike.js): that one is played, and the dawn follows it */
      d.tapThrough("lethal");
      var blow = d.running() === "lethal" || !!(d.next && d.next() === "lethal"), after = 400 + 260 + 1020 + 600;
      d.idle().then(function(){ if(cancelled) return; clearTimeout(t); t = setTimeout(function(){ setReady(true); }, after - (blow ? 260 : 0));
        d.enqueue({kind: "ko", side: loser, dmg: 0, after: blow, end: endCue(res.kind), from: 0, to: 0, els: {dim: dim.current, sky: sky.current, sweep: blade.current, result: word.current}}); });
      t = setTimeout(function(){ setReady(true); }, after + 2400);   /* a table that never comes to rest still lets you leave */
      return function(){ cancelled = true; clearTimeout(t); };
    } else t = setTimeout(function(){ setReady(true); }, 600);
    return function(){ clearTimeout(t); };
  }, [phase]);
  /* the line under DAWNBREAK, told to YOU (REVIEW-2 #4): the announcer's one reading of the engine's {winner, how}. app.js hands this
     sheet viewer-relative seats (0 is always you), so a seat-1 phone is told its own result. */
  var res = root.DawnUIAnnounce ? root.DawnUIAnnounce.resultOf({winner: p.winner, how: p.how}, 0, p.names)
    : {kind: me ? "win" : "fell", line: me ? "You win" : "You fall", sub: ""};
  /* the two pages are keyed apart: the KO leaves its last frame on its nodes (the director's `keep`), and a page that reused one wore its dimming */
  if(phase === "pad"){
    var ex = p.extra || null, ac = (ex && ex.acts) || {}, A = ac.a || p.alt || {label: "New opponent", onClick: p.onNew}, B = ac.b || {label: "Leave", onClick: p.onLeave};
    var C = ac.c || {label: p.rematchLabel || "Rematch", onClick: p.onRematch, busy: p.rematchBusy};
    /* what the sheet says is read, never invented: the Circuit's own tallies for the chips, the pad's own lines for the rest.
       The Circuit's plain line ("Saved to your record on this phone.") is now a chip on the paper; its slot is the "one more" nudge; the pad's one fact (the biggest hit) is the paper's own line. */
    var chips = PAD().chips(p.saved, root.DawnUICircuit || null);
    return html`<div class=${"scr f7" + (ex ? " " + ex.cls : "")} key="pad" data-b="result-pad" role="dialog" aria-modal="true" aria-label="Result" ref=${(root.DawnUIMenu || {}).dlg}><div class="frame">
      <div class="veil res" aria-hidden="true"></div>
      <div class="rescol" data-b="rescol"><div class="pwrap"><${PAD().Paper} pad=${p.pad} names=${p.names} first=${p.first} turn=${p.turn} result=${true} winner=${p.winner} how=${p.how} light=${p.light} chips=${chips} clock=${p.clock} beside=${p.beside} fork=${p.fork}/></div>
      ${ex && ex.plate}${p.onAsk && asks ? html`<button class="cap ask" data-tap data-b="ask" onClick=${function(){ p.onAsk(function(){ setAsks(false); }); }}>Was anything unclear? <b>Tell us</b></button>` : ex && ex.cap && !p.cap ? html`<div class="cap" data-b="cap">${p.winner === 0 ? "One more?" : "Run it back?"}</div>` : null}
      ${p.cap ? html`<div class="cap rd" role="status" data-b="round">${p.cap}</div>` : null}
      <div class="acts2">${hasLk ? html`<button class="btn sec rvb" data-tap data-b="look-open" onClick=${openLk}>${lk === "fail" ? "No connection. Try again" : "Look back"}</button>` : null}<div class="row">${A.none ? null : html`<button class="btn sec" data-tap data-b=${A.id ? "round-" + A.id : "new"} onClick=${A.onClick}>${A.label}</button>`}<button class=${"btn sec" + (B.dng ? " dng" : "")} data-tap data-b="leave" onClick=${B.onClick}>${B.label}</button>${p.guide ? html`<button class="ib dk gnb" aria-label=${"Write a note on " + p.guide.foe} data-tap data-b="note" onClick=${function(){ setNote(p.guide.text || ""); }}><${Ico} n="book"/></button>` : null}</div>
        <button class=${"btn" + (C.busy ? " dis" : "")} disabled=${!!C.busy} data-tap=${C.busy ? undefined : ""} data-b="rematch" onClick=${C.onClick}>${C.label}</button></div></div>
      ${p.guide && note != null ? html`<div class="scrim gns" onClick=${function(){ setNote(null); }}></div><div class="sheet mn gns" data-b="note-sheet" role="dialog" aria-modal="true" aria-label="Your note" ref=${(root.DawnUIMenu || {}).dlg}>
        <div class="mh"><h2>Your note</h2><span class="chip br">vs ${p.guide.foe}</span><button class="ib dk" aria-label="Close" data-tap data-b="note-close" onClick=${function(){ setNote(null); }}><${Ico} n="x"/></button></div>
        <div class="mb"><p class="gn-p">What you learned, for the next game against ${p.guide.foe}. It shows before that game and on your sideboard.</p>
          <textarea class="gn-ta" data-b="note-text" rows="4" maxlength="600" aria-label=${"Your notes on " + p.guide.foe} value=${note} onInput=${function(e){ setNote(e.target.value); }}></textarea></div>
        <div class="foot" style="display:flex;gap:10px;padding:14px 10px 14px"><button class="btn sec" data-tap data-b="note-cancel" onClick=${function(){ setNote(null); }}>Cancel</button><button class="btn" style="flex:1" data-tap data-b="note-save" onClick=${function(){ p.guide.onSave(note); setNote(null); }}>Save the note</button></div></div>` : null}
      ${p.look && lk === true && root.DawnUILook ? html`<${root.DawnUILook.Sheet} ...${p.look} onClose=${function(){ setLk(false); }}/>` : null}</div></div>`;
  }
  return html`<div class=${"scr f7 ko-" + res.kind} key="ko" data-b="result-ko"><div class="frame">
    <div class="hubcover" aria-hidden="true"></div>
    ${phase === "ko" ? html`<div class="veil" ref=${dim} style="background:#000;opacity:0"></div>` : html`<div class="veil" ref=${veil}></div>`}
    <${Sky} kind=${res.kind} heroes=${p.heroes} innerRef=${sky} hidden=${phase === "ko" && !!p.director}/>
    <div class=${"word " + res.kind} ref=${word} data-b="word" style=${phase === "ko" && p.director ? "opacity:0" : ""}><b>Dawn</b><b>break</b><span>${res.line}</span><small>${res.sub}</small></div>
    <div class="blade" ref=${blade} data-b="blade" style=${phase === "ko" ? "opacity:0" : ""}></div>
    ${tapReady ? html`<span class="tapon">Tap to continue</span><button class="tapfull" aria-label="Continue" data-tap data-b="continue" ref=${takes} onClick=${function(){ setPhase("pad"); }}></button>` : null}
  </div></div>`;
}

return {askNow: askNow, told: told, Result: Result, skyFaces: skyFaces, endCue: endCue};
});
