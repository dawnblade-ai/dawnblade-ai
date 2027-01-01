/* ============================================================
   ui/fullscreen.js — DawnUIFull: THE WHOLE SCREEN (user, 2026-12-22: "is full screen mode possible? If so, build it up!").

   Two roads, because phones differ. Which one a device has is asked of the browser, never guessed from a version:
     THE SWITCH  Android and desktop browsers have the Fullscreen API: one tap hides the browser's bars.
     THE ICON    An iPhone's Safari offers that API to video only. An iPad has it, but lays a close button over the page that cannot be
                 removed and ends full screen on a swipe down, which is how this table is played (MDN browser-compat-data,
                 Element.requestFullscreen, safari_ios, read 2026-12-22). Both open a page WITHOUT browser bars from a Home Screen icon
                 (play.html's apple-mobile-web-app-capable, app.webmanifest), so there the button opens three steps.
   state()  "on"     the switch is on
            "off"    this browser can; it is not on
            "app"    already whole: opened from its icon, or the browser's own F11. Nothing to offer
            "steps"  an iPhone or iPad in a browser: show the steps
            "none"   neither road (an app's built-in browser): offer nothing
   THE CHOICE IS KEPT (`dawnui.full`): a browser leaves full screen on every load and lets a page back in only from a tap, so the first
   tap of a later visit takes it back. The player leaving (Escape, Android's back, the switch) turns the choice off, or the next tap
   would drag them in again; the page going away or to the background is not the player leaving.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIFull = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var KEY = "dawnui.full";
var doc = function(){ return root.document || {}; }, nav = function(){ return root.navigator || {}; };
function wants(){ try { return root.localStorage.getItem(KEY) === "1"; } catch(e){ return false; } }
function keep(on){ try { root.localStorage.setItem(KEY, on ? "1" : "0"); } catch(e){} }
function mq(q){ try { return !!(root.matchMedia && root.matchMedia(q).matches); } catch(e){ return false; } }

function held(){ return !!(doc().fullscreenElement || doc().webkitFullscreenElement); }
function able(){ var e = doc().documentElement || {}; return !!((doc().fullscreenEnabled || doc().webkitFullscreenEnabled) && (e.requestFullscreen || e.webkitRequestFullscreen)); }
/* an iPad's Safari calls itself a Mac; no Mac has a touch screen */
function pad(){ return /iPad/.test(nav().userAgent || "") || (nav().platform === "MacIntel" && nav().maxTouchPoints > 1); }
function apple(){ return /iPhone|iPod/.test(nav().userAgent || "") || pad(); }
function state(){
  if(held()) return "on";
  if(nav().standalone === true || mq("(display-mode: fullscreen)")) return "app";
  if(apple()) return mq("(display-mode: standalone)") ? "app" : "steps";
  return able() ? "off" : mq("(display-mode: standalone)") ? "app" : "none";
}

/* portrait is the design: a phone in full screen is held upright (the browser lets go by itself when full screen ends) */
function upright(){
  try {
    var s = root.screen, o = s && s.orientation;
    if(o && o.lock && mq("(pointer: coarse)") && Math.min(s.width, s.height) < 600){ var p = o.lock("portrait"); if(p && p.catch) p.catch(function(){}); }
  } catch(e){}
}
/* both must be called from a tap. Resolve true when the browser did it; a refusal is false, never an error */
function ask(o, names, arg){
  for(var i = 0; i < names.length; i++) if(o && o[names[i]]) try { return Promise.resolve(o[names[i]](arg)).then(function(){ return true; }, function(){ return false; }); } catch(e){ return Promise.resolve(false); }
  return Promise.resolve(false);
}
function enter(){ return ask(doc().documentElement, ["requestFullscreen", "webkitRequestFullscreen"], {navigationUI: "hide"}).then(function(ok){ if(ok) upright(); return ok; }); }
function leave(){ keep(false); return ask(doc(), ["exitFullscreen", "webkitExitFullscreen"]); }
function toggle(){ return held() ? leave() : enter(); }

/* ---------------- who is told: the title's button and the menu's row ---------------- */
var subs = [];
function onChange(f){ subs.push(f); return function(){ subs = subs.filter(function(x){ return x !== f; }); }; }
function tell(){ subs.slice().forEach(function(f){ f(state()); }); }

/* ANDROID'S OWN INSTALL OFFER: held here, so Chrome's bar never covers the table's buttons, and given back as a row in the menu */
var offer = null;
function installable(){ return !!offer && mq("(pointer: coarse)"); }
function install(){
  var o = offer; offer = null;
  if(!o) return Promise.resolve(false);
  return ask(o, ["prompt"]).then(function(ok){ tell(); return ok; });
}

/* the manifest is attached here, never as a plain tag: from file:// WebKit calls it a cross-origin error. play.html still names it, so
   sw.js keeps it and tools/site.js ships it */
function manifest(){
  var d = doc(), l = d.querySelector && d.querySelector('link[rel="dawn-later"][data-group="app"]'), m;
  if(!l || !/^https?:$/.test((root.location || {}).protocol || "")) return false;
  m = d.createElement("link"); m.rel = "manifest"; m.href = l.getAttribute("href"); d.head.appendChild(m);
  return true;
}

var going = false;
function changed(){
  if(held()) keep(true);
  else if(!going && doc().visibilityState !== "hidden") keep(false);
  tell();
}
function back(){ if(wants() && state() === "off") enter(); }
function start(){
  var d = doc();
  if(!d.addEventListener) return;
  manifest();
  ["fullscreenchange", "webkitfullscreenchange"].forEach(function(n){ d.addEventListener(n, changed); });
  root.addEventListener("pagehide", function(){ going = true; });
  root.addEventListener("pageshow", function(){ going = false; });
  root.addEventListener("beforeinstallprompt", function(e){ e.preventDefault(); offer = e; tell(); });
  root.addEventListener("appinstalled", function(){ offer = null; tell(); });
  d.addEventListener("click", back, true);
}
if(typeof document !== "undefined" && root.document && !(typeof module === "object" && module.exports)) start();

/* ---------------- what the player sees ---------------- */
var P = root.htmPreact || {};
var html = P.html, useState = P.useState, useEffect = P.useEffect;
var F = function(){ return root.DawnUIFlow || {}; };
function Ico(p){ return F().Ico(p); }
function useFull(){ var s = useState(0); useEffect(function(){ return onChange(function(){ s[1](function(n){ return n + 1; }); }); }, []); return state(); }

/* the title's corner button. `onSteps` opens the steps where there is no switch */
function Corner(p){
  var st = useFull();
  if(st === "app" || st === "none") return null;
  var t = st === "on" ? "Leave full screen" : "Full screen";
  return html`<button class="ib fsb" aria-label=${t} title=${t} data-tap data-b="full" onClick=${function(){ if(st === "steps") p.onSteps(); else toggle(); }}><${Ico} n=${st === "on" ? "small" : "full"}/></button>`;
}
/* the menu's rows */
function Rows(p){
  var st = useFull();
  return html`${st === "on" || st === "off" ? html`<button class="mrow" data-tap data-b="row-full" aria-pressed=${st === "on" ? "true" : "false"} onClick=${toggle}><${Ico} n="full"/><span class="t">Full screen</span><${F().Switch} on=${st === "on"}/></button>` : null}
    ${st === "steps" ? html`<button class="mrow" data-tap data-b="row-full" onClick=${p.onSteps}><${Ico} n="full"/><span class="t">Full screen</span><${Ico} n="next"/></button>` : null}
    ${st !== "app" && installable() ? html`<button class="mrow" data-tap data-b="row-install" onClick=${install}><${Ico} n="addto"/><span class="t">Add to Home Screen</span></button>` : null}`;
}
/* the steps. `backup()` writes the player's file (ui/select.js); an app opened from its icon keeps its own storage, so without it a
   player's name and record would seem lost there */
function Steps(p){
  var s = useState(false), saved = s[0], setSaved = s[1], dev = pad() ? "iPad" : "iPhone";
  var row = function(n, ico, t, sub){ return html`<li data-b=${"full-step-" + n}><i>${n}</i><span class="t"><b>${t}</b><small>${sub}</small></span>${ico ? html`<${Ico} n=${ico}/>` : html`<img src="icons/icon.svg" alt="" width="28" height="28"/>`}</li>`; };
  return html`<div class="sheet mn fsg" data-b="full-sheet" role="dialog" aria-modal="true" aria-label="Full screen" ref=${(root.DawnUIMenu || {}).dlg}>
    <div class="mh"><h2>Full screen</h2><button class="ib dk" aria-label="Close" data-tap data-b="menu-close" onClick=${p.onClose}><${Ico} n="x"/></button></div>
    <div class="mb">
      <p>On an ${dev}, a game fills the screen when you open it from the Home Screen. You set it up once.</p>
      <ol>${row(1, "share", "Tap Share", "In Safari it can sit behind the \u2022\u2022\u2022 button")}
        ${row(2, "addto", "Tap Add to Home Screen", "Scroll down. Keep Open as Web App on")}
        ${row(3, null, "Open Dawnblade from its icon", "No address bar, no browser buttons")}</ol>
      <div class="keep"><h3>Bring your record</h3>
        <p>The icon keeps its own saves, apart from this browser.${p.table && p.net ? " This table stays here, so finish it first." : ""} Save a backup now: it carries your record, your sideboards, your settings${p.table && !p.net ? " and this game" : " and a game in progress"}. Then open the icon, tap your name on the title and choose Restore a backup.</p>
        <button class="btn sec" data-tap data-b="full-backup" onClick=${function(){ setSaved(p.backup() ? "ok" : "no"); }}>Save a backup</button>
        ${saved ? html`<span class="lab" role="status" data-b="full-saved">${saved === "ok" ? "It is in your downloads" : "Could not save it here"}</span>` : null}</div>
      <p class="sm">No Add to Home Screen in the list? Open this page in Safari and try again.</p>
    </div></div>`;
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
/* ---- BACK ON THE FLOW SCREENS (P16a) ----
   Off the title and off the table (the table keeps its own entries, above), the app holds ONE history entry; a back gesture that pops
   it presses the screen's own Back button (every flow screen draws one, `BACK` below), so the gesture steps back exactly as the
   button does and never leaves play.html from F2/F3/F4/the select/WHO. On the title the entry is let go (the next back leaves, as a
   page should). A pop that lands ON our own entry is the table unwinding its own above it (it may exit onto a flow screen), not a back past ours:
   it is ignored.
   `f` is {held, skip, screen}; `screen()` names the screen now. Pure of React: a drive and a node drill may call it with a fake `root`. */
const BACK = '.scr [aria-label="Back"], .scr [aria-label^="Back to "][data-b="back"]';   /* the record's names its door (ui/circuit-view.js `Bk`) */
function holdFlow(r, f){
  const H = r.history;
  if(!H || !H.pushState) return { sync: () => {}, off: () => {} };
  const flow = sc => sc !== "table" && sc !== "f1";
  const tok = String(Math.random()).slice(2), ours = st => !!(st && st.dawn === "flow" && st.id === tok);   /* this page's own entry, not a stale one a reload left */
  /* THE TABLE'S OWN STEPS LAND LATER, on a slow phone after the next screen stands. Held before that, the late one looked like the player's Back: a replay opened from the result shut by itself, without a word (v9.90) */
  let asked = false;
  const going = () => r.dawnGoing && Date.now() - r.dawnGoing < 2000;
  const sync = () => {
    if(going()){ if(!asked){ asked = true; r.setTimeout(() => { asked = false; sync(); }, 40); } return; }
    const sc = f.screen();
    if(flow(sc) && !f.held){ try { H.pushState({dawn: "flow", id: tok}, ""); f.held = true; } catch(e){} }
    else if(sc === "f1" && f.held){ f.held = false; f.skip++; try { H.back(); } catch(e){ f.skip--; } }
  };
  const pop = e => {
    if(going()){ r.dawnGoing = 0; return; }
    if(f.skip > 0){ f.skip--; return; }
    const sc = f.screen();
    if(sc === "table" || ours(H.state)) return;
    if(!f.held) return;
    f.held = false;
    const d = r.document, b = d && (d.querySelector('.scr [data-b="sums-close"]') || d.querySelector(BACK));
    if(b && !b.disabled) b.click();
    r.setTimeout(sync, 0);                      /* still on a flow screen (or one with no Back): hold again */
  };
  /* ESCAPE (J234) presses what is in sight, the nearest first: a card being read, a sheet's scrim, then the screen's Back. A sheet with an Escape of its
     own (the menu, the rules, Look back) has answered by the time this looks; in a text box the first press only leaves the box */
  const esc = e => { if(e.key !== "Escape" || e.repeat) return; const d = r.document, on = d.activeElement;
    if(on && /^(INPUT|TEXTAREA)$/.test(on.tagName)) return on.blur();
    r.setTimeout(() => { if(e.defaultPrevented || f.screen() === "table") return;
      const b = d.querySelector('.scr [data-b="reader"]') || d.querySelector('.scr [data-b="scrim"]') || [...d.querySelectorAll(BACK)].pop();
      if(b && !b.disabled) b.click(); }, 0); };
  const keep = e => trail(e, () => f.screen() === "table"); r.addEventListener("keydown", keep, true);
  r.addEventListener("popstate", pop); r.addEventListener("keydown", esc);
  return { sync, off: () => { r.removeEventListener("keydown", keep, true); r.removeEventListener("popstate", pop); r.removeEventListener("keydown", esc); } };
}


return {KEY: KEY, state: state, toggle: toggle, enter: enter, leave: leave, install: install, installable: installable, onChange: onChange, wants: wants,
  start: start, Corner: Corner, Rows: Rows, Steps: Steps, holdFlow: holdFlow, BACK: BACK};
});
