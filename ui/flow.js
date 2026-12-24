/* ============================================================
   CRESCENDO — ui/flow.js  ·  DawnUIFlow: the screens around the table (README step 7)
   docs/crescendo/SCREENS-FLOW.md F1-F4 and F6-F9 · mockups/flow-1 ... flow-9 · markup and classes are the mockups' own, styled by
   ui/flow.css (the mockups' sheet, scoped under `.stage.fl`), so a box in the mockup is the same box here.

     Title (F1) · Ways (F2) · Heroes (F3, the grid and the peek) · SitDown (F4) · Menu (F8: menu, JUDGE!!, concede, game log)
     Result (F7: the KO frame, then the result pad) · Waiting (F9)         + `catalog` (the real HEROES, real art, the real decks)

   NOTHING INVENTED: hero names, art, life and decks come from window.HEROES / DECKS and the pinned pool through the engine's own
   loaders (DawnCards, DawnGame); a card's words are the pool's. Screens that need a feature this build does not have yet (the
   tutorial mirror, two phones, the server table) are drawn and say so; they never pretend.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIFlow = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var P = root.htmPreact || {};
var html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef;
var PAD = function(){ return root.DawnUIPad; };
var CP = function(){ return root.DawnUICircuitPlay || null; };

var SPRITE = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true"><defs><symbol id="fl-i-back" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-next" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></symbol><symbol id="fl-i-dots" viewBox="0 0 24 24"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></symbol><symbol id="fl-i-pad" viewBox="0 0 24 24"><rect x="5" y="3.5" width="14" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 9h7M8.5 13h7M8.5 17h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol><symbol id="fl-i-gear" viewBox="0 0 24 24"><path d="M9.2 4.9L9.9 2.2L14.1 2.2L14.8 4.9L15.0 5.0L17.4 3.6L20.4 6.6L19.0 9.0L19.1 9.2L21.8 9.9L21.8 14.1L19.1 14.8L19.0 15.0L20.4 17.4L17.4 20.4L15.0 19.0L14.8 19.1L14.1 21.8L9.9 21.8L9.2 19.1L9.0 19.0L6.6 20.4L3.6 17.4L5.0 15.0L4.9 14.8L2.2 14.1L2.2 9.9L4.9 9.2L5.0 9.0L3.6 6.6L6.6 3.6L9.0 5.0Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.1" fill="none" stroke="currentColor" stroke-width="1.9"/></symbol><symbol id="fl-i-speed" viewBox="0 0 24 24"><path d="M4.5 17a7.5 7.5 0 1115 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 17l4.2-5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.7" fill="currentColor"/></symbol><symbol id="fl-i-sound" viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol><symbol id="fl-i-share" viewBox="0 0 24 24"><path d="M12 15V4M8 7.5L12 4l4 3.5M6 11v8h12v-8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-full" viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-small" viewBox="0 0 24 24"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-addto" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8.500v7M8.500 12h7" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></symbol><symbol id="fl-i-book" viewBox="0 0 24 24"><path d="M4 5.5C7 4.5 9.5 4.8 12 6.5c2.5-1.7 5-2 8-1v13c-3-1-5.5-.7-8 1-2.5-1.7-5-2-8-1z M12 6.5v13" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></symbol><symbol id="fl-i-flag" viewBox="0 0 24 24"><path d="M6 21V4M6 5h11l-2.5 4 2.5 4H6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-judge" viewBox="0 0 24 24"><path d="M12 3.5l9 16H3z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 10v4.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="17" r="1.3" fill="currentColor"/></symbol><symbol id="fl-i-board" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 12h17" stroke="currentColor" stroke-width="2"/></symbol><symbol id="fl-i-log" viewBox="0 0 24 24"><path d="M5 6h14M5 11h14M5 16h9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></symbol><symbol id="fl-i-coach" viewBox="0 0 24 24"><path d="M12 3.5a6 6 0 00-3.4 10.9c.6.5.9 1.1.9 1.8V17h5v-.8c0-.7.3-1.3.9-1.8A6 6 0 0012 3.5zM9.8 20h4.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-left" viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6M20 6v12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-right" viewBox="0 0 24 24"><path d="M10 6l6 6-6 6M4 6v12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-down" viewBox="0 0 24 24"><path d="M6 11l6 6 6-6M5 20h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-up" viewBox="0 0 24 24"><path d="M6 13l6-6 6 6M5 4h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-shield" viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9.5C7.5 20 4 17 4 12V6z" fill="currentColor"/></symbol><symbol id="fl-i-power" viewBox="0 0 24 24"><path d="M5 19l9-9M14 10l5-5.5.5-.5-.5 4.5L14.8 13zM7.6 16.4l-2.2 2.2M4.5 14.8l4.7 4.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-lock" viewBox="0 0 24 24"><rect x="5.5" y="10.5" width="13" height="9.5" rx="2" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/></symbol><symbol id="fl-i-deck" viewBox="0 0 24 24"><rect x="6" y="3.5" width="12" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 2h8a2 2 0 012 2v13" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".6"/></symbol><symbol id="fl-i-hand" viewBox="0 0 24 24"><rect x="4" y="6" width="10" height="14" rx="1.8" transform="rotate(-12 9 13)" fill="none" stroke="currentColor" stroke-width="2"/><rect x="10" y="5" width="10" height="14" rx="1.8" transform="rotate(10 15 12)" fill="none" stroke="currentColor" stroke-width="2"/></symbol><symbol id="fl-i-heart" viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0112 7.4 4.3 4.3 0 0119.5 10c0 5.4-7.5 10-7.5 10z" fill="currentColor"/></symbol><symbol id="fl-m-ai" viewBox="0 0 48 48"><circle cx="24" cy="18" r="8" fill="none" stroke="currentColor" stroke-width="3"/><path d="M9 42c1-9 7-14 15-14s14 5 15 14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M36 6l1.6 3.6L41 11l-3.4 1.4L36 16l-1.6-3.6L31 11l3.4-1.4z" fill="#F2C66E"/><path d="M11 9l1 2.2L14 12l-2 .8L11 15l-1-2.2L8 12l2-.8z" fill="#F2C66E" opacity=".7"/></symbol><symbol id="fl-m-phones" viewBox="0 0 48 48"><rect x="4" y="12" width="17" height="30" rx="4" transform="rotate(-8 12 27)" fill="none" stroke="currentColor" stroke-width="3"/><rect x="27" y="6" width="17" height="30" rx="4" transform="rotate(8 36 21)" fill="none" stroke="currentColor" stroke-width="3"/><path d="M19 27c3-4 7-4 10 0" fill="none" stroke="#F2C66E" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="36" r="1.6" fill="currentColor"/><circle cx="36" cy="30" r="1.6" fill="currentColor"/></symbol><symbol id="fl-m-online" viewBox="0 0 48 48"><circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" stroke-width="3"/><path d="M8 24h32M24 8c-7 5-7 27 0 32M24 8c7 5 7 27 0 32" fill="none" stroke="currentColor" stroke-width="2.4" opacity=".75"/><path d="M36 5l3 5 5.4.9-4 3.8 1 5.4-5.4-2.7-5 2.8.9-5.6-4-3.8L33 9.6z" fill="#F2C66E" transform="scale(.62) translate(18 -2)"/></symbol><symbol id="fl-m-circuit" viewBox="0 0 48 48"><path d="M3 38h42" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M14 38L20 24M34 38L28 24M24 38V30" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".8" fill="none"/><path d="M12 38c0-9 5-14 12-14s12 5 12 14" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="15" r="6.5" fill="#F2C66E"/><path d="M24 3v3.5M13 8l2.500 2.500M35 8l-2.500 2.500M7 17h3.500M37.500 17H41" stroke="#F2C66E" stroke-width="2.600" stroke-linecap="round"/></symbol></defs></svg>';

/* ---------------- storage: conveniences only, every access guarded ---------------- */
function store(k, v){
  try {
    if(v === undefined) return root.localStorage.getItem(k);
    root.localStorage.setItem(k, v); return v;
  } catch(e){ return v === undefined ? null : v; }
}
var K_SPEED = "dawnui.speed", K_COACH = "dawnui.coach", K_WAY = "dawnui.lastway";
/* QUICK PAY (J131, user 2026-12-20): "0" turns off the table's own payConfirm after an exact pitch (ui/table.js `autoKey`); on unless stored off */
var K_PAY = "dawnui.quickpay";
var K_PAY_SAID = "dawnui.quickpay.said";   /* R32: the one line that says it played a card for you, once per device (ui/table.js) */
function readLast(){
  try { var o = JSON.parse(store(root.DawnUISession ? root.DawnUISession.LAST_KEY : "dawnblade.crescendo.last") || "null"); return o && typeof o === "object" ? o : null; } catch(e){ return null; }
}

/* ---------------- the catalog: the real heroes, art and decks ---------------- */
var _db = null, _cache = {};
function db(){
  if(_db) return _db;
  var C = root.DawnCards;
  C.setCDN(root.CDN);
  _db = C.buildMaps((root.DAWN_POOL || []).filter(function(c){ return c && c.name; }).map(C.mapDbCard));
  return _db;
}
var catalog = {
  list: function(){ return root.HEROES || []; }, db: db,
  byKey: function(k){ return catalog.list().filter(function(h){ return h.k === k; })[0] || null; },
  art: function(k){ var h = catalog.byKey(k); return h && root.DawnCards ? (root.DawnCards.setCDN(root.CDN), root.DawnCards.cdnImg(h.code)) : null; },
  /* the hero's own card and its deck as printed, grouped by card (resolved through the same loader the table uses) */
  info: function(k){
    if(_cache[k]) return _cache[k];
    var h = catalog.byKey(k), G = root.DawnGame, C = root.DawnCards, d = G.parseDeck(root.DECKS[k]);
    var card = C.resolveEntry(db(), d.hero, (h.code || "").slice(0, 3) || null);
    var seen = {}, groups = [];
    d.deck.forEach(function(e){
      var key = e.name + "|" + e.p;
      if(!seen[key]){ var c = C.resolveEntry(db(), e, null); seen[key] = {card: c, n: 0, name: e.name, pitch: c && c.pitch || e.p}; groups.push(seen[key]); }
      seen[key].n += e.q || 1;
    });
    groups.sort(function(a, b){ return (a.pitch || 9) - (b.pitch || 9) || (a.name < b.name ? -1 : 1); });
    var total = groups.reduce(function(n, g){ return n + g.n; }, 0);
    return (_cache[k] = {hero: h, card: card, groups: groups, total: total, life: card && card.life, type: String(card && card.tt || "").replace(/\s+Hero.*$/, "")});
  },
  /* an opponent "drawn by fate": any hero but yours */
  draw: function(not, rnd){
    var all = catalog.list().filter(function(h){ return h.k !== not; });
    return all[Math.floor((rnd == null ? Math.random() : rnd) * all.length)].k;
  }
};
var PITCH = {1: "red", 2: "yellow", 3: "blue"};
var firstName = function(n){ return String(n || "").split(/[ ,]/)[0]; };
var nameOf = function(k){ var h = catalog.byKey(k); return h ? h.n : k; };

/* ---------------- small parts ---------------- */
function Sprite(){ return html`<div class="fl-sprite" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden" dangerouslySetInnerHTML=${{__html: SPRITE}}></div>`; }
function Ico(p){ return html`<svg class="ico" style=${p.style || ""}><use href=${"#fl-i-" + p.n}/></svg>`; }
/* THE ALPHA BADGE (ALPHA §7, Alpha M9, v7.45): ONE component, so "ALPHA v7.xx" reads the same on every screen that wears it (the
   title's corner, the menu's about block). The version is the page's own APP_VER, never typed. NOTICE is the fan-made line any
   public build carries: Flesh and Blood is Legend Story Studios' game, and Dawnblade is not theirs. */
var NOTICE = "Flesh and Blood is Legend Story Studios\u2019 game. Dawnblade is a fan-made, non-profit sparring table \u2014 not affiliated with or endorsed by Legend Story Studios.";
function Alpha(p){
  var v = root.APP_VER || "";
  return html`<span class="alpha" data-b=${(p && p.b) || "alpha"} role="img" aria-label=${"Alpha, version " + v}><b>Alpha</b><span class="v">v${v}</span></span>`;
}
function Back(p){ return html`<button class=${"ib" + (p.dk ? " dk" : "")} aria-label="Back" data-tap data-b=${p.b || "back"} style=${p.style || ""} onClick=${p.onClick}><${Ico} n="back"/></button>`; }
/* THE THUMB BAR (ALPHA §3, J10, v7.40): Back is never at the top of a screen. Its one home is the bottom-left of the screen's bottom row,
   beside the screen's primary, where a thumb rests (tools/ui-flow-drive.js --only thumb holds every flow screen to it). */
function Thumb(p){ return html`<div class=${"tb" + (p.cls ? " " + p.cls : "")} data-b="thumb">${p.onBack ? html`<${Back} dk=${p.dk} b=${p.b} onClick=${p.onBack}/>` : null}${p.children}</div>`; }
var bg = function(url, extra){ return url ? "background-image:url(" + url + ")" + (extra ? ";" + extra : "") : ""; };
function Sheen(){ return html`<i class="sheen" aria-hidden="true"></i>`; }   /* ui/feel.css: a brass band crosses a pressed or hovered button */
function Switch(p){ return html`<i class=${"sw" + (p.on ? " on" : "")}></i>`; }

/* ============================================================
   THE FLOW'S LOGIC, PURE (test/ui-flow.test.js drills it headless): which modes light, what the coin says, where a networked
   surface is in its life, what a rematch means here, and the hunt for an opponent. DawnUISession is the adapter; nothing here
   judges a rule.
   ============================================================ */
/* F2's four modes, in the mockup's order, each enabled EXACTLY when DawnUISession.modes() says this page can run it */
function modeRows(m){
  m = m || {};
  return [
    /* THE TUTORIAL (T1, user 2026-12-12: "scrap the dummy … for every hero have a tutorial mode which is a mirror match"; T3: the primer and first-time tips, ui/tips.js): your hero against itself, the AI across, the coach on */
    {id: "tutorial", enabled: !!m.local, lead: true, title: "Tutorial", text: "A mirror match: your hero against itself, the coach at your side.", tag: "Start here · Coach on"},
    {id: "ai", enabled: !!m.local, title: "Play an AI hero", text: "A real precon, piloted by the computer.", tag: "Practice · Hero's call on"},
    {id: "phones", enabled: !!m.room, title: "Two phones, one table", text: "Share a four-letter code and play a friend.", tag: "Friendly"},
    {id: "online", enabled: !!m.server, title: "Find an opponent", text: "Sit at the server table and climb the ladder.", tag: "Friendly or ranked"}
  ];
}

/* THE ROLL (a local table: Flesh and Blood rolls a die and the winner chooses who goes first) or THE THROW (a networked table: rock, paper, scissors), as F4 says it. A descriptor {label, text, first, choices|null, ready, coin}:
     choices  what the person may press now ({id, label}); ready: SHUFFLE UP may be pressed; coin: draw the coin. */
var SEAT_CHOICES = [{id: "first", label: "Go first"}, {id: "second", label: "Go second"}];
var THROW_CHOICES = [{id: "rock", label: "Rock"}, {id: "paper", label: "Paper"}, {id: "scissors", label: "Scissors"}];
function seatingLocal(call, foeName, chosen){
  if(call.winner === 0 && call.needsChoice) return {label: "The roll", text: "You won the roll", first: null, choices: SEAT_CHOICES, ready: false, coin: true, die: true, won: true};
  var f = call.first;
  return {label: "The roll", text: f === 0 ? "You go first" : (foeName || "They") + " goes first", first: f, choices: null, ready: true, coin: true, die: true, won: call.winner === 0, chosen: chosen || null};
}
/* THE DIE (J55b, user 2026-12-12: "a livelier roll"): what the F4 die shows as it tumbles and where it lands. Cosmetic only: the
   engine's call (DawnUISession.coinCall) decides who won, and the die lands high when you won it, low when you lost. Pure, so a
   drill reads it: {faces: the tumble's faces in order (never the same face twice running), land: the face it rests on}. */
var PIPS = {1: [[24, 24]], 2: [[15, 15], [33, 33]], 3: [[15, 15], [24, 24], [33, 33]], 4: [[15, 15], [33, 15], [15, 33], [33, 33]],
  5: [[15, 15], [33, 15], [24, 24], [15, 33], [33, 33]], 6: [[15, 14], [33, 14], [15, 24], [33, 24], [15, 34], [33, 34]]};
function dieRoll(won, n){
  var land = won ? 6 : 2, faces = [], f = land;
  n = n == null ? 8 : n;
  for(var i = 0; i < n; i++){
    f = (f + 2 + (i % 3)) % 6 + 1;
    while(f === land || f === faces[i - 1]) f = f % 6 + 1;   /* never the landing face early, never twice running */
    faces.push(f);
  }
  faces.push(land);
  return {faces: faces, land: land};
}
/* the die itself: it tumbles in the coin's slot when the sit-down opens (the faces change as it turns, then it lands); in reduced
   motion (MOTION.md §1.5: the OS setting or the director's switch) it shows its landing face at once. The tumble rides the svg, so
   the director's own coin beat (which moves the wrapper) composes with it. */
var TUMBLE_AT = 800, TUMBLE_MS = 640;
function Die(p){
  var r = dieRoll(p.won), fs = useState(r.faces[0]), face = fs[0], setFace = fs[1], svg = useRef(null);
  useEffect(function(){
    var d = p.director, rm = false, ts = [], anim = null;
    try { rm = d && d.reduced ? d.reduced() : !!(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch(e){ rm = false; }
    if(rm){ setFace(r.land); return; }
    var step = TUMBLE_MS / r.faces.length;
    r.faces.forEach(function(f, i){ ts.push(setTimeout(function(){ setFace(f); }, TUMBLE_AT + Math.round(i * step))); });
    try {
      if(svg.current && svg.current.animate) anim = svg.current.animate([
        {transform: "translateY(0) rotate(0deg) scale(1)"}, {transform: "translateY(-46px) rotate(260deg) scale(1.08)", offset: .35},
        {transform: "translateY(0) rotate(540deg) scale(1)", offset: .7}, {transform: "translateY(-10px) rotate(650deg) scale(1)", offset: .85},
        {transform: "translateY(0) rotate(720deg) scale(1)"}], {duration: TUMBLE_MS, delay: TUMBLE_AT, easing: "cubic-bezier(.2,.7,.3,1)"});
    } catch(e){ anim = null; }
    return function(){ ts.forEach(clearTimeout); if(anim) try { anim.cancel(); } catch(e){} };
  }, [p.won]);
  return html`<svg ref=${svg} viewBox="0 0 48 48" aria-hidden="true" data-face=${face}><rect x="5" y="5" width="38" height="38" rx="9" fill="#F5F0E4" stroke="#0A0E10" stroke-opacity=".5" stroke-width="2"/><g fill="#0A0E10">${PIPS[face].map(function(c){ return html`<circle cx=${c[0]} cy=${c[1]} r="3.4"/>`; })}</g></svg>`;
}
function seatingNet(s, foeName){
  var w = s.awaiting ? s.awaiting() : null, c = s.coin ? s.coin() : null, me = s.seat;
  if(w === "throw") return {label: "The throw", text: "Throw", first: null, choices: THROW_CHOICES, ready: false, coin: true};
  if(w === "seat") return {label: "The throw", text: "You won the throw", first: null, choices: SEAT_CHOICES, ready: false, coin: true, won: true};
  if(c && c.first != null) return {label: "The throw", text: c.first === me ? "You go first" : (foeName || "They") + " goes first", first: c.first === me ? 0 : 1, choices: null, ready: s.phase && s.phase() === "playing", coin: true};
  return {label: "The coin", text: "Throwing…", first: null, choices: null, ready: false, coin: true};
}
/* where a networked surface is: wait (the friend or the server has not arrived) | sit (both heroes known: the coin) | play | end | drop (the
   other phone went quiet mid-game) | fail (it never came up) */
function netStage(s, err){
  if(err) return "fail";
  if(!s) return "wait";
  var ph = s.phase(), st = s.state && s.state();
  /* a room's channel closing is reported by the channel's own status (the app sets `dropped` from openNetworked's onStatus); the referee session's phase does not move */
  if(s.dropped && st && !st.over) return "drop";
  if(ph === "fault" || ph === "closed") return st ? (st.over ? "end" : "drop") : "fail";
  if(ph === "connecting") return "wait";
  if(ph === "ended") return "end";
  if(ph === "playing") return "play";
  var lob = s.lobby && s.lobby();
  return lob && lob.heroes[0] != null && lob.heroes[1] != null ? "sit" : "wait";
}
/* what Rematch means: local (the session deals a fresh game) | server (both ask; the referee opens a table) | none (a two-phone room has no
   rematch protocol: the honest button is "New table") */
function rematchKind(s){ return !s ? "none" : !s.networked ? "local" : s.server ? "server" : "none"; }
/* FIND AN OPPONENT (F9 server): ask the queue, sit at the table it names, and while it waits ask again every beat; the server decides every
   match. deps: {seek(q), open(table) -> Promise<surface>, setTimer, clearTimer}; hooks: {onSurface(surface, info), onFail(err)}. */
function findOpponent(deps, hooks){
  var stopped = false, timer = null, table = null, surface = null;
  function loop(beat){
    timer = deps.setTimer(function(){
      timer = null;
      if(stopped) return;
      deps.seek({table: table}).then(function(r){
        if(stopped) return null;
        if(r.state === "waiting" || r.state === "taken") return loop(r.beat);
        /* somebody else's table opened to us while we waited at our own (the referee closed ours): let ours go and sit at theirs */
        if(r.state === "matched" && r.table !== table){
          var old = surface; surface = null; table = r.table;
          if(old){ try { old.dispose(); } catch(e){} }
          return deps.open(r.table, true).then(function(sf){
            surface = sf;
            if(stopped){ try { sf.dispose(); } catch(e){} return; }
            hooks.onSurface(sf, {matched: true, typical: null, table: r.table});
          });
        }
      }).then(null, function(e){ if(!stopped) hooks.onFail(e); });
    }, beat);
  }
  deps.seek({}).then(function(r){
    if(stopped) return null;
    table = r.table;
    return deps.open(r.table, r.state === "matched").then(function(sf){
      surface = sf;
      if(stopped){ try { sf.dispose(); } catch(e){} return; }
      hooks.onSurface(sf, {matched: r.state === "matched", typical: r.typical || null, table: r.table});
      if(r.state !== "matched") loop(r.beat);
    });
  }).then(null, function(e){ if(!stopped) hooks.onFail(e); });
  return {
    /* STOP LOOKING / PLAY THE AI: the seek is cancelled (its table closes) and the surface is let go */
    cancel: function(){
      stopped = true; if(timer != null) deps.clearTimer(timer);
      try { deps.seek({cancel: true}).then(null, function(){}); } catch(e){}
      if(surface){ try { surface.dispose(); } catch(e){} }
    },
    table: function(){ return table; }
  };
}

/* ============================================================
   F1 Title
   ============================================================ */
function Title(p){
  var last = readLast(), key = last && catalog.byKey(last.hero) ? last.hero : (catalog.list()[0] || {}).k, h = catalog.byKey(key);
  /* THE FIRST FIVE MINUTES (P15): a player who has never sat at a table (no last choice, nothing to resume or rejoin) is led into the
     Tutorial; Single player steps down beside it, and Multiplayer takes the Tutorial's link (the same two buttons, the same three links) */
  var fresh = !last && !p.resume && !p.back;
  return html`<div class="scr f1" data-b="title">
    <div class="bg"><div class="sunglow"></div><div class="sun"></div>
      <svg class="rays" viewBox="-210 -210 420 420" aria-hidden="true"><g stroke="#F2C66E" stroke-width="1.2" stroke-linecap="round" opacity=".55"><path d="M0 -96V-196M0 96V196M68 -68L138 -138M-68 -68L-138 -138M68 68L138 138M-68 68L-138 138"/><path d="M37 -89L75 -181M-37 -89L-75 -181M89 -37L181 -75M-89 -37L-181 -75M89 37L181 75M-89 37L-181 75M37 89L75 181M-37 89L-75 181" opacity=".5"/></g><circle r="88" fill="none" stroke="#D8A23E" stroke-opacity=".35" stroke-width="1.2"/></svg></div>
    <div class="frame">
      <div class="top"><${Alpha} b="alpha-title"/><button class="ib" aria-label="Settings" title="Settings" data-tap data-b="gear" onClick=${p.onGear}><${Ico} n="gear"/></button>${root.DawnUIFull ? html`<${root.DawnUIFull.Corner} onSteps=${p.onFull}/>` : null}</div>
      <div class="mark"><div class="wm w1">Dawn</div>
        <svg class="blade" viewBox="0 0 393 22" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="bl" x1="0" x2="1"><stop offset="0" stop-color="#CFCABD"/><stop offset=".6" stop-color="#F5F0E4"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient></defs>
          <circle cx="12" cy="11" r="4.5" fill="#D8A23E"/><rect x="14" y="9" width="30" height="4" rx="1.5" fill="#8A6420"/><rect x="42" y="2.5" width="7" height="17" rx="2.5" fill="#F2C66E"/>
          <path d="M49 8H356L386 11L356 14H49Z" fill="url(#bl)"/><path d="M52 11H352" stroke="#0A0E10" stroke-opacity=".28" stroke-width=".9"/><path d="M49 8H356L386 11" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".7"/>
          <path d="M386 4.5L387.6 9.4L392.5 11L387.6 12.6L386 17.5L384.4 12.6L379.5 11L384.4 9.4Z" fill="#F2C66E"/></svg>
        <div class="wm w2">Blade</div><span class="stamp" data-b="stamp" aria-hidden="true">Alpha</span></div>
      <p class="tag">Flesh and Blood practice. Ready-made decks, your hero.</p>
      <div class="band">
        <button class="artband hero" aria-label="Change your hero" data-tap data-b="band" onClick=${p.onHero} style=${"top:0;bottom:0;background-size:132% auto;background-position:50% 23%;" + bg(catalog.art(key))}></button>
        <div class="shade"></div><div class="who"><span class="lab" style="color:var(--ink-1)">Your hero</span><b>${h ? firstName(h.n) : ""}</b></div>
        ${p.who ? html`<button class="whochip" data-tap data-b="who-chip" aria-label="Who's playing: your name, your player ID and your backup" onClick=${p.onWho}><span class="nmx">${p.who.name || "Player"}</span><span class="mono">${root.DawnUIIdentity ? root.DawnUIIdentity.fmtId(p.who.id) : ""}</span></button>` : null}
        <span class="chip br" style="position:absolute;right:var(--gut);bottom:8px">Change ›</span>
      </div>
      <div class="cta">${p.resume ? html`<button class="btn" data-tap data-b="resume" aria-label=${"Resume your game: " + firstName((catalog.byKey(p.resume.hero) || {}).n || "") + " against " + firstName((catalog.byKey(p.resume.foe) || {}).n || "")} onClick=${p.resume.go}><${Sheen}/>Resume</button><button class="btn sec back" data-tap data-b="play" onClick=${p.onPlay}><${Sheen}/>Single player</button>` : fresh ? html`<button class="btn" data-tap data-b="lead-tut" aria-label="Start here: the Tutorial, a mirror match with the coach at your side" onClick=${p.onTrain}><${Sheen}/>Tutorial</button><button class="btn sec back" data-tap data-b="play" onClick=${p.onPlay}><${Sheen}/>Single player</button>` : html`<button class="btn" data-tap data-b="play" onClick=${p.onPlay}><${Sheen}/>Single player</button>${p.back ? html`<button class="btn sec back" data-tap data-b="back-table" aria-label=${"Back to your table " + p.back.code} onClick=${p.onBack}><${Sheen}/>Back to your table</button>` : html`<button class="btn sec back" data-tap data-b="multi" onClick=${p.onMulti}><${Sheen}/>Multiplayer</button>`}`}</div>
      <div class="row3"><button class="link" data-tap data-b="circuit" onClick=${p.onCircuit}><${Sheen}/>The Circuit</button>
        ${fresh ? html`<button class="link" data-tap data-b="multi" onClick=${p.onMulti}><${Sheen}/>Multiplayer</button>` : html`<button class="link" data-tap data-b="train" aria-label="A tutorial: a mirror match, the coach on" onClick=${p.onTrain}><${Sheen}/>Tutorial</button>`}<button class="link" data-tap data-b="rules" onClick=${p.onRules}><${Sheen}/>Learn the rules</button></div>
      <div class="foot" data-b="notice"><span class="nfm">Fan-made · non-profit · no ads, ever</span><small><span class="nfc">Fan-made · not</span><span class="nfr">Not</span> affiliated with Legend Story Studios</small></div>
    </div></div>`;
}

/* ============================================================
   F2 Ways to play
   ============================================================ */
function Ways(p){
  var key = (readLast() || {}).foe, foe = catalog.byKey(key) || catalog.list()[2];
  var rows = modeRows(p.modes).filter(function(r){ return !p.multi || r.id === "phones" || r.id === "online"; }), last = store(K_WAY);
  /* the way you took last time is lit (a first visit lights none: the Tutorial's tag says where to start); taking one remembers it */
  var on = {}; [["tutorial", p.onTutorial], ["ai", p.onAI], ["phones", p.onPhones], ["online", p.onServer], ["circuit", p.onCircuit]].forEach(function(x){ on[x[0]] = function(){ store(K_WAY, x[0]); if(x[1]) x[1](); }; });
  var icon = {tutorial: "i-coach", phones: "m-phones", online: "m-online", circuit: "m-circuit"};
  var cards = rows.slice(), cp = CP();
  if(cp && root.DawnCircuit && !p.multi) cards.splice(2, 0, Object.assign({enabled: true}, cp.WAYS_CARD));
  return html`<div class=${"scr f2" + (cards.length > rows.length ? " cx" : "")} data-b="ways"><div class="frame">
    <div class="hdr" style="height:76px"><h1><span class="sub">${p.multi ? "Multiplayer · " : ""}${["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven"][cards.length] || cards.length} way${cards.length === 1 ? "" : "s"} to play</span>How do you want to play?</h1></div>
    <div class="modes">
      ${cards.map(function(r){
        var pic = r.id === "ai" ? html`<span class="pic art hero" style=${"background-size:300%;background-position:50% 17%;box-shadow:0 0 0 2px var(--opp);" + bg(foe && catalog.art(foe.k))}></span>`
          : html`<span class="pic"><svg><use href=${"#fl-" + icon[r.id]}/></svg></span>`;
        return html`<button class=${"mode" + (r.id === last && r.enabled ? " lead" : "")} disabled=${!r.enabled} aria-disabled=${r.enabled ? "false" : "true"} style=${r.enabled ? "" : "opacity:.5"} data-tap=${r.enabled ? "" : undefined} data-b=${"mode-" + r.id} onClick=${r.enabled ? on[r.id] : null}>
          ${pic}<span style="flex:1;min-width:0"><h3>${r.title}</h3><p>${r.text}</p><span class="tg"><span class="lab" style=${r.id === last && r.enabled ? "color:var(--brass)" : ""}>${r.enabled ? r.tag : "Not at this table yet"}</span></span></span>
          ${r.enabled ? html`<${Ico} n="next"/>` : null}</button>`;
      })}
    </div>
    <div class="foot"><${Thumb} onBack=${p.onBack}><button class="link" data-tap data-b="rules" onClick=${p.onRules}><${Ico} n="book" style="width:20px;height:20px;margin-right:8px"/>New here? Learn the rules in two minutes</button></${Thumb}></div>
  </div></div>`;
}

/* ============================================================
   F3 Choose your hero (+ the peek)
   ============================================================ */
function Heroes(p){
  var st = useState(p.peek || null), peek = st[0], setPeek = st[1];
  var rd = useState(null), card = rd[0], setCard = rd[1];
  var en = useState(false), atEnd = en[0], setEnd = en[1];
  var heroes = catalog.list(), cur = p.current;
  var info = peek ? catalog.info(peek) : null;
  var title = p.mode === "foe" ? "Choose your opponent" : "Choose your hero";
  return html`<div class="scr f3" data-b="heroes"><div class="frame">
    <div class="hdr"><h1><span class="sub">${p.mode === "foe" ? "Step 3 of 3" : "Step 2 of 3"}</span>${title}</h1>${p.fixedFoe && catalog.byKey(p.fixedFoe) ? html`<span class="chip br" data-b="foe-chip" style="position:absolute;left:253px;top:20px;width:130px;height:28px;justify-content:center">Foe \u00b7 ${firstName(catalog.byKey(p.fixedFoe).n)}</span>` : null}</div>
    ${p.online ? html`<div class="fr" data-b="fr"><div class="seg two" role="radiogroup" aria-label="Kind of table">${[["friendly", "Friendly"], ["ranked", "Ranked"]].map(function(x){
        var on = (p.ranked ? "ranked" : "friendly") === x[0];
        return html`<button class=${on ? "on" : ""} role="radio" aria-checked=${on ? "true" : "false"} data-tap data-b=${"seg-" + x[0]} onClick=${function(){ p.onRanked(x[0] === "ranked"); }}>${x[1]}</button>`; })}</div>
      <span class="lab" data-b="fr-note">${p.ranked ? "Counts toward both ratings. Needs a player name." : "Just for fun. Nothing is recorded."}</span></div>` : null}
    <div class=${"grid sc"} style=${(peek ? "pointer-events:none;" : "") + (p.online ? "top:150px" : "")} data-b="grid"
        onScroll=${function(e){ var g = e.currentTarget, end = g.scrollTop + g.clientHeight >= g.scrollHeight - 6; if(end !== atEnd) setEnd(end); }}>
      ${heroes.map(function(h){
        var label = h.k === "viserai_bw" || /Between Worlds/.test(h.n) ? "Viserai BW" : firstName(h.n);
        return html`<button class=${"tile hero" + (h.k === cur ? " last" : "")} aria-label=${h.n} data-tap data-b=${"tile-" + h.k} style=${bg(catalog.art(h.k))} onClick=${function(){ setPeek(h.k); }}>
          <span class="tn">${label}</span><span class="tc">${h.cls || ""}</span>${CP() ? CP().tilePips(h.k) : null}${h.k === cur ? html`<span class="lastdot">Last</span>` : null}</button>`;
      })}<i class="pad"></i>
    </div>
    ${peek ? null : html`<div class=${"gfade" + (atEnd ? " end" : "")} aria-hidden="true" data-b="gfade"><span class="lab">${heroes.length} heroes</span></div>`}
    ${peek ? null : html`<${Thumb} cls="gback" dk=${true} onBack=${p.onBack}/>`}
    ${peek ? html`<div class="scrim full" data-b="scrim" onClick=${function(){ setPeek(null); }}></div>
      <div class="sheet pk" data-b="peek">
        <div class="ban hero" style=${bg(catalog.art(peek))}><i class="bshade"></i>
          <div class="bn"><span class="lab" style="color:var(--ink-1)">${info.type} · Chapter ${info.hero.ch}</span><b>${firstName(info.hero.n)}</b>${CP() ? CP().peekPips(peek) : null}</div></div>
        <p class="bl">${info.hero.blurb || ""}</p>
        <div class="stats">${info.life != null ? html`<span class="chip"><${Ico} n="heart" style="width:14px;height:14px;color:var(--damage)"/>Life ${info.life}</span>` : null}
          <span class="chip"><${Ico} n="deck" style="width:14px;height:14px"/>${info.total} cards</span></div>
        <div class="dk-l"><span class="lab">The deck, as printed</span><span class="lab">Tap a card</span></div>
        <div class="dstrip sc" style="overflow-x:auto;overflow-y:hidden;touch-action:pan-x">
          ${info.groups.map(function(g){
            return html`<button class=${"dc cd t56 " + (PITCH[g.pitch] || "")} data-tap aria-label=${g.name} onClick=${function(){ setCard(g.card); }}>${g.card && g.card.img ? html`<img alt=${g.name} src=${g.card.img}/>` : html`<span style="font:var(--t-label);padding:3px">${g.name}</span>`}<span class="strip"></span><span class="x">×${g.n}</span></button>`;
          })}
        </div>
        <div class="sitbar"><${Thumb} dk=${true} b="peek-close" onBack=${function(){ setPeek(null); }}><button class="btn" data-tap data-b="sit" onClick=${function(){ p.onPick(peek); }}>${(p.mode === "foe" ? "Face " : "Sit down as ") + firstName(info.hero.n)}</button></${Thumb}></div>
      </div>` : null}
    ${card ? html`<div class="scrim full" style="z-index:90" data-b="reader" onClick=${function(){ setCard(null); }}></div>
      <div class="reader" data-b="reader-card" style="position:absolute;left:50%;top:84px;transform:translateX(-50%);width:250px;z-index:91" onClick=${function(){ setCard(null); }}>
        ${card.img ? html`<img alt=${card.name} src=${card.img} style="width:250px;border-radius:12px;box-shadow:var(--e4)"/>` : null}
        <p style="margin-top:10px;font:var(--t-body);color:var(--ink-0);background:rgba(10,14,16,.86);border-radius:12px;padding:10px 12px">${String(card.tx || "").split("\n").filter(Boolean).map(function(t){ return html`<span style="display:block">${t}</span>`; })}</p>
      </div>` : null}
  </div></div>`;
}

/* ============================================================
   F4 Sit down: you below, them above, the coin on the seam
   ============================================================ */
function SitDown(p){
  var me = catalog.info(p.hero), them = catalog.info(p.foe), sg = p.seating || {label: "The coin", text: "You go first", first: 0, choices: null, ready: true, coin: true};
  var coin = useRef(null), win = useRef(null);
  useEffect(function(){
    var d = p.director; if(!d || !sg.coin || sg.first == null) return;
    d.enqueue({kind: "start", els: {coin: coin.current, win: win.current}, pose: {coin: {x: 0, y: 0, s: 1}}});
  }, [p.hero, p.foe, sg.first, sg.coin]);
  var role = function(i){ return String(i.type) + " · life " + (i.life == null ? "" : i.life); };
  var foeName = firstName(them.hero.n);
  var cx = p.ctx || null, fixFoe = !!(cx && (cx.kind === "daily" || cx.kind === "road" || cx.kind === "tutorial")), fixHero = !!(cx && cx.kind === "daily"), label = cx && CP() ? CP().sitLabel(cx, p.foe) : null;
  var coinArt = sg.first === 0 ? catalog.art(p.hero) : (sg.first === 1 ? catalog.art(p.foe) : null);
  return html`<div class="scr f4" data-b="sitdown">
    <div class="bg"><div class="half o hero" style=${bg(catalog.art(p.foe))}></div><div class="half y hero" style=${bg(catalog.art(p.hero))}></div><div class="tint o"></div><div class="tint y"></div>
      <svg class="seam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="54" x2="100" y2="46" stroke="#F2C66E" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg></div>
    <div class="frame">
      ${fixFoe ? null : html`<button class="hit" aria-label="Change your opponent" data-tap data-b="hit-opp" style="top:52px;height:calc(46% - 52px)" onClick=${p.onFoe}></button>`}
      ${fixHero ? null : html`<button class="hit" aria-label="Change your hero" data-tap data-b="hit-you" style="top:54%;height:calc(46% - 76px)" onClick=${p.onHero}></button>`}
      ${label ? html`<span class="lab" data-b="sit-label" style="position:absolute;left:var(--gut);right:var(--gut);top:20px;z-index:6;color:var(--brass-hi)">${label}</span>` : null}
      <div class="nameo" style="pointer-events:none"><span class="lab">${"Them · " + (p.net ? "your opponent" : p.foe === p.hero ? "your mirror" : cx && cx.kind === "camp" ? "your pick" : "drawn by fate")}</span><b>${foeName}</b><i class="bar3"></i><span class="lab">${role(them)}</span></div>
      ${p.note ? html`<div class="gnote" data-b="sit-note"><span class="lab">Your note</span><p>${p.note}</p></div>` : null}
      ${p.net || fixFoe ? null : html`<span class="swap" style="right:var(--gut);top:calc(46% - 56px)"><span class="tp">Tap to </span>swap ›</span>`}
      ${sg.coin ? (sg.die
        ? html`<div class="coin die" ref=${coin} data-b="coin" aria-label="The roll"><${Die} won=${!!sg.won} director=${p.director}/></div>`
        : html`<div class="coin" ref=${coin} data-b="coin"><div class="face hero" style=${bg(coinArt)}>${coinArt ? "" : "?"}</div></div>`) : null}
      <div class="slab" ref=${win} data-b="slab"><span class="lab">${sg.label || "Ready"}</span><b>${sg.text}</b></div>
      ${sg.choices ? html`<div class="seatpick" data-b="seatpick">${sg.choices.map(function(c){ return html`<button class="btn sec" data-tap data-b=${"pick-" + c.id} onClick=${function(){ p.onChoose(c.id); }}>${c.label}</button>`; })}</div>` : null}
      <div class="namey" style="pointer-events:none"><span class="lab">You</span><b>${firstName(me.hero.n)}</b><i class="bar3"></i><span class="lab">${role(me)}</span></div>
      ${fixHero ? null : html`<span class="swap low" style="right:var(--gut);bottom:84px"><span class="tp">Tap to </span>change ›</span>`}
      <div class="hub"><${Back} dk=${true} onClick=${p.onBack}/><button class="btn sec" data-tap aria-label="Sideboard: your equipment, cuts and notes" data-b="gear" onClick=${p.onDeck}><${Ico} n="deck"/>Deck</button>
        ${root.DawnUIChannel ? html`<${root.DawnUIChannel.ChannelButton} cls=${"btn" + (sg.ready ? "" : " dis")} b="shuffle" label="Shuffle up" disabled=${!sg.ready} fixed=${true} ms=${2000} armKey=${String(!!sg.ready)} onFire=${function(){ if(sg.ready) p.onShuffle(); }}/>`
          : html`<button class=${"btn" + (sg.ready ? "" : " dis")} disabled=${!sg.ready} data-tap=${sg.ready ? "" : undefined} data-b="shuffle" onClick=${sg.ready ? p.onShuffle : null}>Shuffle up</button>`}</div>
    </div></div>`;
}

/* ============================================================
   F8 Menu (+ JUDGE!!, concede, the game log) and the ranked name sheet live in ui/menu.js (DawnUIMenu, split out at v7.40, Alpha M7a,
   when this file reached its 60 KiB cap). Re-exported here as thin wrappers, so every caller of DawnUIFlow.Menu / .NameAsk is unchanged.
   ============================================================ */
function Menu(p){ return html`<${root.DawnUIMenu.Menu} ...${p}/>`; }
function NameAsk(p){ return html`<${root.DawnUIMenu.NameAsk} ...${p}/>`; }

/* ============================================================
   F7 The result: the KO frame (the word DAWN / BREAK, split by the blade), then the result pad
   ============================================================ */
function Result(p){
  var st = useState(p.conceded ? "frame" : "ko"), phase = st[0], setPhase = st[1];
  var ready = useState(false), tapReady = ready[0], setReady = ready[1];
  var ns = useState(null), note = ns[0], setNote = ns[1];   /* the sideboard guide's note sheet (M8): null = closed */
  var rs = useState(false), rv = rs[0], setRv = rs[1];   /* T5a: the tutorial's review sheet (ui/review.js) */
  /* V7: no game has been played on a first visit, so the review's file comes when it is asked for (ui/lazy.js, group "review") */
  var hasRv = p.review && (root.DawnUIReview || root.DawnUILazy && root.DawnUILazy.can("review"));
  var openRv = function(){ if(root.DawnUIReview) return setRv(true); root.DawnUILazy.load("review", root).then(function(){ setRv(true); }, function(){ setRv("fail"); }); };
  var veil = useRef(null), word = useRef(null), blade = useRef(null), dim = useRef(null);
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
        d.enqueue({kind: "ko", side: loser, dmg: 0, after: blow, from: 0, to: 0, els: {dim: dim.current, sweep: blade.current, result: word.current}}); });
      t = setTimeout(function(){ setReady(true); }, after + 2400);   /* a table that never comes to rest still lets you leave */
      return function(){ cancelled = true; clearTimeout(t); };
    } else t = setTimeout(function(){ setReady(true); }, 600);
    return function(){ clearTimeout(t); };
  }, [phase]);
  /* the line under DAWNBREAK, told to YOU (REVIEW-2 #4): the announcer's one reading of the engine's {winner, how}. app.js hands this
     sheet viewer-relative seats (0 is always you), so a seat-1 phone is told its own result. */
  var res = root.DawnUIAnnounce ? root.DawnUIAnnounce.resultOf({winner: p.winner, how: p.how}, 0, p.names)
    : {kind: me ? "win" : "fell", line: me ? "You win" : "You fall", sub: ""};
  if(phase === "pad"){
    var ex = p.extra || null, ac = (ex && ex.acts) || {}, A = ac.a || {label: "New opponent", onClick: p.onNew}, B = ac.b || {label: "Leave", onClick: p.onLeave, dng: true};
    var C = ac.c || {label: p.rematchLabel || "Rematch", onClick: p.onRematch, busy: p.rematchBusy};
    /* what the sheet says is read, never invented: the Circuit's own tallies for the chips, the pad's own lines for the rest.
       The Circuit's plain line ("Saved to your record on this phone.") is now a chip on the paper; its slot is the "one more" nudge; the pad's one fact (the biggest hit) is the paper's own line. */
    var chips = PAD().chips(p.saved, root.DawnUICircuit || null);
    return html`<div class=${"scr f7" + (ex ? " " + ex.cls : "")} data-b="result-pad"><div class="frame">
      <div class="veil res" aria-hidden="true"></div>
      <${PAD().Paper} pad=${p.pad} names=${p.names} first=${p.first} turn=${p.turn} result=${true} winner=${p.winner} chips=${chips} style=${ex ? "" : "top:66px;height:470px"}/>
      ${ex && ex.plate}${ex && ex.cap ? html`<div class="cap" data-b="cap">${p.winner === 0 ? "One more?" : "Run it back?"}</div>` : null}
      <div class="acts2">${hasRv ? html`<button class="btn sec rvb" data-tap data-b="review" onClick=${openRv}>${rv === "fail" ? "No connection. Try again" : "Review the game"}</button>` : null}<div class="row"><button class="btn sec" data-tap data-b="new" onClick=${A.onClick}>${A.label}</button><button class=${"btn sec" + (B.dng ? " dng" : "")} data-tap data-b="leave" onClick=${B.onClick}>${B.label}</button>${p.guide ? html`<button class="ib dk gnb" aria-label=${"Write a note on " + p.guide.foe} data-tap data-b="note" onClick=${function(){ setNote(p.guide.text || ""); }}><${Ico} n="book"/></button>` : null}</div>
        <button class=${"btn" + (C.busy ? " dis" : "")} disabled=${!!C.busy} data-tap=${C.busy ? undefined : ""} data-b="rematch" onClick=${C.onClick}>${C.label}</button></div>
      ${p.guide && note != null ? html`<div class="scrim gns" onClick=${function(){ setNote(null); }}></div><div class="sheet mn gns" data-b="note-sheet">
        <div class="mh"><h2>Your note</h2><span class="chip br">vs ${p.guide.foe}</span><button class="ib dk" aria-label="Close" data-tap data-b="note-close" onClick=${function(){ setNote(null); }}><${Ico} n="x"/></button></div>
        <div class="mb"><p class="gn-p">What you learned, for the next game against ${p.guide.foe}. It shows before that game and on your sideboard.</p>
          <textarea class="gn-ta" data-b="note-text" rows="4" maxlength="600" aria-label=${"Your notes on " + p.guide.foe} value=${note} onInput=${function(e){ setNote(e.target.value); }}></textarea></div>
        <div class="foot" style="display:flex;gap:10px;padding:14px 10px 14px"><button class="btn sec" data-tap data-b="note-cancel" onClick=${function(){ setNote(null); }}>Cancel</button><button class="btn" style="flex:1" data-tap data-b="note-save" onClick=${function(){ p.guide.onSave(note); setNote(null); }}>Save the note</button></div></div>` : null}
      ${p.review && rv === true && root.DawnUIReview ? html`<${root.DawnUIReview.Sheet} rec=${p.review.rec} foe=${p.review.foe} onClose=${function(){ setRv(false); }}/>` : null}</div></div>`;
  }
  return html`<div class="scr f7" data-b="result-ko"><div class="frame">
    <div class="hubcover" aria-hidden="true"></div>
    ${phase === "ko" ? html`<div class="veil" ref=${dim} style="background:#000;opacity:0"></div>` : html`<div class="veil" ref=${veil}></div>`}
    <div class=${"word " + res.kind} ref=${word} data-b="word" style=${phase === "ko" && p.director ? "opacity:0" : ""}><b>Dawn</b><b>break</b><span>${res.line}</span><small>${res.sub}</small><i class=${me ? "" : "o"}></i></div>
    <div class="blade" ref=${blade} data-b="blade" style=${phase === "ko" ? "opacity:0" : ""}></div>
    ${tapReady ? html`<span class="tapon">Tap to continue</span><button class="tapfull" aria-label="Continue" data-tap data-b="continue" onClick=${function(){ setPhase("pad"); }}></button>` : null}
  </div></div>`;
}

/* ============================================================
   Learn the rules: the keywords you will meet, as the Comprehensive Rules write them (data/crkw.js, pinned verbatim by
   tools/pin-crkw.js). Nothing of ours but the heading: each row is the CR number, the keyword and its defining sentence.
   ============================================================ */
function Rules(p){
  var rows = (root.DAWN_CRKW && root.DAWN_CRKW.rows) || [];
  return html`<div class="scr f8" data-b="rules"><div class="frame"><div class="scrim" onClick=${p.onClose}></div>
    <div class="sheet mn" data-b="rules-sheet">
      <div class="mh"><h2>The rules</h2><span class="chip br">Keywords</span><button class="ib dk" aria-label="Close" data-tap data-b="rules-close" onClick=${p.onClose}><${Ico} n="x"/></button></div>
      <div class="mb rl-list" data-b="rules-list">
        <p class="rl-intro">The keywords you will meet, as the Comprehensive Rules write them.</p>
        ${rows.map(function(r){ return html`<div class="rl"><b>${r.n}</b><i>CR ${r.r}</i><p>${root.DawnUIPanels && root.DawnUIPanels.Glyphs ? html`<${root.DawnUIPanels.Glyphs} s=${r.t}/>` : String(r.t == null ? "" : r.t).replace(/\{([a-z])\}/gi, "$1")}</p></div>`; })}
        ${rows.length ? null : html`<p class="rl-intro">The rules are not loaded.</p>`}
      </div></div></div></div>`;
}

/* ============================================================
   F9 Waiting. `ai` = the quiet chip on the table; the rest are full screens (two phones and the server are not at this
   table yet: they are drawn so the flow is complete and are reached by ?screen=f9&v=... only).
   ============================================================ */
function Dots(){ return html`<span class="dots"><i></i><i></i><i></i></span>`; }
function Thinking(p){ return html`<div class="scr f9 think-wrap" style="pointer-events:none" data-b="thinking"><div class="think" data-b="think">${p.name} is thinking<${Dots}/></div></div>`; }
function Seat(p){ return html`<div class="seat"><div class=${"c " + (p.hero ? "me hero" : "em")} style=${p.hero ? bg(catalog.art(p.hero)) : ""}>${p.hero ? "" : "?"}</div><span class="lab">${p.label}${p.dots ? html`<${Dots}/>` : null}</span></div>`; }
function Waiting(p){
  var v = p.v || "phone", me = p.hero || (catalog.list()[0] || {}).k;
  var code = p.code || "K7QM";
  var sun = function(dim){ return html`<div class=${"sunrise" + (dim ? " dim" : "")}><div class="halo"></div><div class="disc"></div><div class="horizon"><i></i></div></div>`; };
  /* Back sits in the bottom row (the thumb bar); where a bottom button already goes back (Stop looking, Back to the title) it is that button */
  var tb = function(btn){ return html`<${Thumb} dk=${true} onBack=${p.onBack}>${btn}</${Thumb}>`; };
  var seats = function(l){ return html`<div class="seats" style="margin-top:12px"><${Seat} hero=${me} label=${"You · " + firstName(nameOf(me))}/><div class="thread"></div><${Seat} label=${l} dots=${true}/></div>`; };
  var body = null;
  /* the quiet panel over a live table has the bout above it and no back arrow (the table is the screen); reached on its own (?screen=f9&v=quiet) it has a page and a way back */
  var solo = v === "quiet" && !!p.onBack;
  if(v === "phone") body = html`<div class="wr" data-b="waiting-phone"><div class="stack">${sun()}<div class="h"><h1>Waiting for your friend</h1><p>Tell them this code, or send it from your phone.</p></div>
      <div class="codes">${code.split("").map(function(c){ return html`<b>${c}</b>`; })}</div>${seats("Waiting")}</div>
      <div class="btns">${tb(html`<button class="btn" data-tap data-b="share" onClick=${function(){ var t = "Join my Dawnblade table: " + code; try { if(root.navigator.share) root.navigator.share({text: t}); else root.navigator.clipboard.writeText(t); } catch(e){} }}><${Ico} n="share" style="width:22px;height:22px"/>Share the code</button>`)}</div></div>`;
  else if(v === "server") body = html`<div class="wr" style="--btnh:138px" data-b="waiting-server"><div class="stack">${sun()}<div class="h"><h1>${p.ranked ? "Finding you a ranked table" : "Finding you a table"}</h1><p>${p.typical ? "The usual wait is about " + p.typical + " seconds." : "Looking for another player."}</p></div>${seats("Looking")}</div>
      <div class="btns"><button class="btn" data-tap data-b="play-ai" onClick=${p.onPlayAI}>Play the AI while you wait</button><button class="btn sec" data-tap data-b="stop" onClick=${p.onBack}>Stop looking</button></div></div>`;
  else if(v === "fail") body = html`<div class="wr" style="--btnh:138px" data-b="waiting-fail"><div class="stack">${sun(true)}<div class="h"><h1>${p.peer ? "Could not reach the other phone." : "The server did not answer."}</h1><p>Check your connection, then try again. Nothing is lost, and the AI is always at the table.</p></div></div>
      <div class="btns"><button class="btn" data-tap data-b="again" onClick=${p.onAgain}>Try again</button>${tb(html`<button class="btn sec" data-tap data-b="play-ai" onClick=${p.onPlayAI}>Play the AI instead</button>`)}</div></div>`;
  else if(v === "quiet") body = html`<div class="frame" data-b=${p.title ? "waiting-link" : "waiting-quiet"}><div class="scrim"></div><div class="panel"><h2>${p.title || "Waiting for " + (p.name || "your friend") + "'s phone"}</h2><p>${p.text || "Their connection dropped. The table keeps your place and carries on the moment they are back."}</p>
      ${p.busy === false ? null : html`<p style="margin-top:12px"><span class="lab" style="color:var(--brass-hi)">${p.busyLabel || "Waiting"}</span><${Dots}/></p>`}
      ${p.onRetry ? html`<button class="btn" data-tap data-b="reconnect" disabled=${!!p.retrying} onClick=${p.onRetry}>${p.retrying ? "Reconnecting…" : p.retryLabel || "Reconnect"}</button>` : null}
      ${solo ? tb(html`<button class="btn sec" data-tap data-b="leave" onClick=${p.onLeave}>${p.leaveLabel || "Leave the table"}</button>`) : html`<button class="btn sec" data-tap data-b="leave" onClick=${p.onLeave}>${p.leaveLabel || "Leave the table"}</button>`}</div></div>`;
  /* BACK TO YOUR TABLE (SCREENS-REJOIN.md): the page was reloaded or closed mid-game and this phone claims its seat back. One screen for
     reaching the table, for a table that is gone, and for a game that ended: the words say which, and nothing here claims a seat was won
     before the table has answered. */
  else if(v === "rejoin") body = html`<div class="wr" style=${p.onAgain ? "--btnh:138px" : ""} data-b="waiting-rejoin"><div class="stack">${sun(!!p.dim)}<div class="h"><h1>${p.title}</h1><p>${p.text}</p></div>${p.dim ? null : html`<p><${Dots}/></p>`}</div>
      <div class="btns">${p.onAgain ? html`<button class="btn" data-tap data-b="again" onClick=${p.onAgain}>Try again</button>` : null}<button class="btn sec" data-tap data-b="leave" onClick=${p.onLeave}>${p.leaveLabel || "Back to the title"}</button></div></div>`;
  return html`<div class="scr f9" data-b="waiting">${v === "quiet" && !solo ? body : solo ? html`<div class="bg" style="position:absolute;inset:0;background:var(--mat-bg)"></div>${body}` : html`<div class="bg" style="position:absolute;inset:0;background:var(--mat-bg)"></div><div class="frame">${body}</div>`}</div>`;
}

return {Alpha: Alpha, NOTICE: NOTICE, Sprite: Sprite, Thumb: Thumb, Title: Title, Ways: Ways, Heroes: Heroes, SitDown: SitDown, Menu: Menu, Result: Result, Rules: Rules, Waiting: Waiting, NameAsk: NameAsk, Thinking: Thinking, modeRows: modeRows, seatingLocal: seatingLocal, seatingNet: seatingNet, dieRoll: dieRoll, netStage: netStage, rematchKind: rematchKind, findOpponent: findOpponent,
        catalog: catalog, store: store, Ico: Ico, Switch: Switch, readLast: readLast, firstName: firstName, K_SPEED: K_SPEED, K_COACH: K_COACH, K_WAY: K_WAY, K_PAY: K_PAY, K_PAY_SAID: K_PAY_SAID};
});
