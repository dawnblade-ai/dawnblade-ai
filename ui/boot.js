/* ============================================================
   ui/boot.js — DawnUIBoot: the phone contract's ONE place (docs/crescendo/PHONE.md rules 2, 3, 8, 9; FRAMEWORK.md 4.3).
   It owns:
     --gh        the glass: the visible height in px, from visualViewport (innerHeight where there is none), set in one
                 rAF-throttled listener. Nothing else in ui/ reads a viewport size. --vh, the stage's height, is the glass less the
                 safe areas (ui/shell.css).
     data-band   compact | regular | tall on <html> (DESIGN-SYSTEM / SCREENS-TABLE 14): what the design changes per height.
     --vw        only with ?w=&h= (a desktop frame for looking at a phone-sized page); a phone never gets it.
     press state a `pressed` class on pointerdown for every [data-tap] / .btn, cleared on release: iOS :active is
                 unreliable without a touch listener on the document (PHONE rule 9), so a passive no-op is kept too.
   Then it mounts the app. Loaded LAST by play.html.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIBoot = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

/* the band, from the visible box: height in design px at 393 wide (FRAMEWORK.md 4.3) */
function bandOf(w, h){
  const hd = h * 393 / w;
  return hd < 600 ? "compact" : hd >= 760 ? "tall" : "regular";
}

/* the visible box as set() last measured it (JUDGE!! sends it with a report: a "screen" report is about a phone) */
let seen = null;
const viewport = () => seen;

function start(){
  const doc = root.document, r = doc.documentElement, q = new URLSearchParams(root.location.search);
  const framed = q.has("w") || q.has("h");
  let raf = 0;
  function set(){
    raf = 0;
    const vv = root.visualViewport;
    const w = framed ? +(q.get("w") || 393) : (vv ? vv.width : root.innerWidth);
    const h = framed ? +(q.get("h") || 660) : (vv ? vv.height : root.innerHeight);
    seen = {w, h, band: bandOf(w, h)};
    r.style.setProperty("--gh", h + "px");
    /* THE iOS KEYBOARD (J12's second half): it shrinks the visual viewport AND pans it down (offsetTop), so a stage pinned to the
       layout viewport's top had its bottom sheet (the JUDGE!! box) under the keyboard or above the screen; the stage follows it */
    r.style.setProperty("--vt", (!framed && vv ? Math.max(0, vv.offsetTop || 0) : 0) + "px");
    if(framed) r.style.setProperty("--vw", w + "px");
    r.setAttribute("data-band", bandOf(w, h));
    if(framed) r.setAttribute("data-framed", ""); else r.removeAttribute("data-framed");
  }
  set();
  if(!framed){
    const on = () => { if(!raf) raf = root.requestAnimationFrame(set); };
    (root.visualViewport || root).addEventListener("resize", on);
    if(root.visualViewport) root.visualViewport.addEventListener("scroll", on);
    root.addEventListener("resize", on);
    root.addEventListener("orientationchange", on);
    root.addEventListener("pageshow", on);
    /* FROM THE HOME SCREEN ICON iOS opens the page one status bar short and grows it within a second (play.html's head says why): it
       says so with a resize; three later looks cost nothing and hold if one is lost */
    if(root.navigator && root.navigator.standalone === true) [500, 1200, 2500].forEach(ms => root.setTimeout(on, ms));
  }

  /* PRESS: a class within the frame of the touch; the action itself fires on pointerup elsewhere */
  doc.addEventListener("touchstart", function(){}, {passive: true});
  let held = null;
  const release = () => { if(held){ held.classList.remove("pressed"); held = null; } };
  doc.addEventListener("pointerdown", e => {
    const t = e.target && e.target.closest ? e.target.closest("[data-tap], .btn") : null;
    release();
    if(t){ held = t; t.classList.add("pressed"); }
  }, true);
  ["pointerup", "pointercancel", "dragstart", "contextmenu"].forEach(n => doc.addEventListener(n, release, true));
  root.addEventListener("blur", release);

  /* A GAME SENT AS A LINK, opened in a page that is here already: only what stands after the # changes, and the page would not notice. Every live game is kept, so it may load again */
  root.addEventListener("hashchange", function(){ if(/^#g=/.test(root.location.hash)) root.location.reload(); });

  pointerWords(root, doc);
  if(root.DawnUIApp && root.DawnUIApp.mount) root.DawnUIApp.mount(doc.getElementById("app"));
  /* the cache waits until the page has everything it asked for: started beside the first load, it would take half of a slow line (V7) */
  if(doc.readyState === "complete") register(root.location, root.navigator);
  else root.addEventListener("load", () => register(root.location, root.navigator), {once: true});
}

/* THE MOUSE'S WORDS (R6, J59 "mobile-only copy on desktop"): a device with a real mouse (hover + fine pointer, asked once, never the width) reads
   "Click", not "Tap". One pass over the page's own text and its aria-label / title, re-run as the page redraws, so every screen and the
   engine's prompt hints follow without a second copy of any line. The Rules rows quote the Comprehensive Rules, so they are left verbatim. */
var TAPWORD = /\b([Tt]ap|TAP)(?= (?:a|an|the|it|to|what|any|one|your|on|here|is)\b)/gi;   /* the instruction only: the feed's "taps to pay" / "tapped" are the game's own (CR 4.4.3d) */
function clickWord(s){ return s.replace(TAPWORD, function(m){ return m === "TAP" ? "CLICK" : m.charAt(0) === "T" ? "Click" : "click"; }); }
function pointerWords(root, doc){
  var fine = false;
  try { fine = !!(root.matchMedia && root.matchMedia("(hover: hover) and (pointer: fine)").matches); } catch(e){}
  if(!fine || !root.MutationObserver || !doc.body) return;
  var skip = function(n){ var e = n.nodeType === 1 ? n : n.parentNode; return !e || !e.closest || !!e.closest(".rl, script, style, [data-verbatim]"); };
  var fixText = function(n){ var s = n.data; if(!/\btap/i.test(s) || skip(n)) return; var t = clickWord(s); if(t !== s) n.data = t; };
  var fixAttrs = function(e){ ["aria-label", "title"].forEach(function(a){ var s = e.getAttribute && e.getAttribute(a); if(s && /\btap/i.test(s) && !skip(e)){ var t = clickWord(s); if(t !== s) e.setAttribute(a, t); } }); };
  var walk = function(n){
    if(n.nodeType === 3) return fixText(n);
    if(n.nodeType !== 1) return;
    fixAttrs(n);
    var w = doc.createTreeWalker(n, 5, null), x;
    while((x = w.nextNode())){ if(x.nodeType === 3) fixText(x); else fixAttrs(x); }
  };
  var queued = [], raf = 0;
  var run = function(){ raf = 0; var q = queued; queued = []; q.forEach(function(n){ if(n.isConnected !== false) walk(n); }); };
  new root.MutationObserver(function(ms){
    ms.forEach(function(m){
      if(m.type === "characterData") queued.push(m.target);
      else if(m.type === "attributes") queued.push(m.target);
      else m.addedNodes.forEach(function(n){ queued.push(n); });
    });
    if(!raf) raf = root.requestAnimationFrame ? root.requestAnimationFrame(run) : root.setTimeout(run, 16);
  }).observe(doc.body, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["aria-label", "title"]});
  walk(doc.body);
}

/* THE CACHE (S2, sw.js): registered on https only, never on file:// (the drives and a saved copy), and on a local
   http server only with ?sw=1 (the cache's own drive). A refusal is harmless: the page simply loads from the network. */
function swWanted(loc){
  if(!loc) return false;
  if(loc.protocol === "https:") return true;
  return loc.protocol === "http:" && /^(localhost|127\.0\.0\.1)$/.test(loc.hostname) && /[?&]sw=1(&|$)/.test(loc.search);
}
function register(loc, nav){
  if(!swWanted(loc) || !nav || !nav.serviceWorker) return false;
  /* update(): ask for sw.js now, not when the browser next decides to (Chromium skips some visits): a release reaches
     a phone on the visit after it ships. sw.js is ~5 KB, the one request a cached visit makes. */
  nav.serviceWorker.register("sw.js").then(reg => reg.update()).catch(() => {});
  return true;
}

if(typeof document !== "undefined" && root.document && !(typeof module === "object" && module.exports)) start();

return {bandOf, start, viewport, swWanted};
});

/* THE TABLE ANSWERS A CURIOUS FINGER (less is more, v9.62): a tap on bare felt leaves a ring in your color. Written down nowhere in the game; it changes
   nothing, takes no tap from anything and is gone in half a second. A swipe (the pager's) or a hold is not a tap. */
(function(root){
  var d = root.document; if(!d || !d.addEventListener) return;
  var down = null;
  d.addEventListener("pointerdown", function(e){ down = e.isPrimary ? {x: e.clientX, y: e.clientY, t: e.timeStamp} : null; }, true);
  d.addEventListener("pointerup", function(e){
    var a = down; down = null;
    if(!a || Math.abs(e.clientX - a.x) > 6 || Math.abs(e.clientY - a.y) > 6 || e.timeStamp - a.t > 350) return;
    var t = e.target, felt = t && t.closest && t.closest('[data-b="world"]');
    if(!felt || t.closest('button,a,input,[data-uid],[data-tap],[data-b="chain"],[role="button"],[role="dialog"]')) return;
    var r = d.createElement("i"); r.className = "touchring"; r.setAttribute("aria-hidden", "true");
    r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px";
    d.body.appendChild(r); root.setTimeout(function(){ r.remove(); }, 600);
  }, true);
})(typeof window !== "undefined" ? window : this);
