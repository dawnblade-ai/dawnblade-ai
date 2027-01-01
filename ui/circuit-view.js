/* ============================================================
   CRESCENDO — ui/circuit-view.js  ·  DawnUICircuitView: THE RECORD's screens C1-C4 and the parts they share with C5-C8
   (docs/crescendo/SCREENS-CIRCUIT.md · mockups/circuit-1 … circuit-4 · ui/circuit.css is the mockups' own sheet, so a box in the
   mockup is the same box here). The rules and the store are ui/circuit.js (DawnCircuit); the SERVER's numbers are engine/servertable.js's
   `ladder` (the very call the classic page's SrvLadder makes) — nothing here computes a rating or a standing.

   TWO SIDES (J563): `side` "solo" = against the computer, behind Single player; "people" = friends and ranked, behind Multiplayer.

     C1 Your record · C2 Heroes and mastery (solo) · C3 Games · C4 The ladder         + the shared parts (sprite, header, seg, pips, move chip,
     game row, portrait), the store handle (`store`/`commit`), the server read (`ladderLoad`, with its cache) and the Circuit's words.
   The sibling file ui/circuit-play.js holds C5-C8 and the F-screen hooks; it reaches these parts as DawnUICircuitView.parts.

   HONESTY (the doc's contract): every number is a finished game's (the store) or the server's own row. No request on open at C1 (it shows the
   cache with its age; REFRESH asks once); C4 is an explicit destination and loads on open. Looking never signs anyone in: the identity is
   passed only when the phone already has one (`known()`), exactly as the classic page.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUICircuitView = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var P = root.htmPreact || {};
var html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef;
var CC = function(){ return root.DawnCircuit; };
var KF = function(){ return root.DawnUIFlow; };

/* ---------------- the Circuit's own icons (the mockups' symbols; the flow's own sprite supplies back, next, check, pad, x, board, flag, book) ---------------- */
var SPRITE = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true"><defs><symbol id="cx-i-up3" viewBox="0 0 24 24"><path d="M12 5l8 13H4z" fill="currentColor"/></symbol><symbol id="cx-i-dn3" viewBox="0 0 24 24"><path d="M12 19L4 6h16z" fill="currentColor"/></symbol><symbol id="cx-i-eq3" viewBox="0 0 24 24"><path d="M5 9h14M5 15h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></symbol><symbol id="cx-i-copy" viewBox="0 0 24 24"><rect x="8" y="8" width="11" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 15V6a2 2 0 012-2h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol><symbol id="cx-i-trash" viewBox="0 0 24 24"><path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="cx-i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v5.500" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/><circle cx="12" cy="7.800" r="1.300" fill="currentColor"/></symbol><symbol id="cx-i-road" viewBox="0 0 24 24"><path d="M9 3L5 21M15 3l4 18M12 5v3M12 11v3M12 17v3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></symbol><symbol id="cx-i-sun" viewBox="0 0 24 24"><circle cx="12" cy="14" r="5" fill="currentColor"/><path d="M12 3v3M4.5 7l2 2M19.5 7l-2 2M2 18h20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol><symbol id="cx-i-cal" viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol><symbol id="cx-i-off" viewBox="0 0 24 24"><path d="M3 9a14 14 0 0118 0M6.5 12.5a9 9 0 0111 0M10 16a4 4 0 014 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="19" r="1.4" fill="currentColor"/><path d="M4 4l16 16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></symbol><symbol id="cx-i-ladder" viewBox="0 0 24 24"><path d="M7 3v18M17 3v18M7 7h10M7 12h10M7 17h10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></symbol><symbol id="cx-i-heroes" viewBox="0 0 24 24"><circle cx="12" cy="9" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4.5 20c.8-4 3.7-6 7.5-6s6.700 2 7.500 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol><symbol id="cx-i-seal" viewBox="0 0 24 24"><path d="M12 2.5l2.4 1.7 3-.2.9 2.8 2.5 1.7-1 2.8 1 2.8-2.500 1.7-.9 2.800-3-.2L12 21.500l-2.400-1.700-3 .2-.9-2.800L3.200 15.500l1-2.800-1-2.800L5.700 8.200l.9-2.800 3 .2z" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/><path d="M8.500 12.200l2.500 2.500 4.500-5" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-m-circuit" viewBox="0 0 48 48"><path d="M3 38h42" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M14 38L20 24M34 38L28 24M24 38V30" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".8" fill="none"/><path d="M12 38c0-9 5-14 12-14s12 5 12 14" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="15" r="6.5" fill="#F2C66E"/><path d="M24 3v3.5M13 8l2.500 2.500M35 8l-2.500 2.500M7 17h3.500M37.500 17H41" stroke="#F2C66E" stroke-width="2.600" stroke-linecap="round"/></symbol></defs></svg>';
var OWN = {info: 1, up3: 1, dn3: 1, eq3: 1, copy: 1, trash: 1, road: 1, sun: 1, cal: 1, off: 1, ladder: 1, heroes: 1, seal: 1};
function Sprite(){ return html`<div class="cx-sprite" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden" dangerouslySetInnerHTML=${{__html: SPRITE}}></div>`; }
function Ic(n, px){ return html`<svg class="ico" style=${px ? "width:" + px + "px;height:" + px + "px" : ""}><use href=${"#" + (OWN[n] ? "cx-i-" : "fl-i-") + n}/></svg>`; }

/* ---------------- heroes and words ---------------- */
var heroes = function(){ return root.HEROES || []; };
var heroOf = function(k){ return heroes().filter(function(h){ return h.k === k; })[0] || null; };
var shortOf = function(h){ return h ? (h.short || String(h.n || "").split(/[ ,]/)[0]) : ""; };
var hname = function(k){ return k === "dummy" ? "The Dummy" : k === "none" ? "no hero yet" : (heroOf(k) ? shortOf(heroOf(k)) : String(k || "").replace(/^./, function(c){ return c.toUpperCase(); })); };
var first = function(k){ var h = heroOf(k); return h ? String(h.n || "").split(/[ ,]/)[0] : hname(k); };
var art = function(k){ var K = KF(); return K && k !== "dummy" && k !== "none" ? K.catalog.art(k) : null; };
var pad2 = function(n){ return (n < 10 ? "0" : "") + n; };
var plural = function(n, one, many){ return n + " " + (n === 1 ? one : many || one + "s"); };
var NUMW = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
var numw = function(n){ return n >= 0 && n <= 10 ? NUMW[n] : String(n); };
var cap1 = function(s){ return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; };
var WEEKDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
var MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/* "just now" / "N min ago" / "N h ago" up to 48 h / "N d ago" (the classic page's `ladAgo` rhythm); `ladAgo` is the classic's own words, for the ladder */
function ago(at, now){
  var m = Math.floor(Math.max(0, (now == null ? Date.now() : now) - at) / 60000);
  if(m < 1) return "just now";
  if(m < 60) return m + " min ago";
  var h = Math.floor(m / 60);
  return h < 48 ? h + " h ago" : Math.floor(h / 24) + " d ago";
}
function ladAgo(at, now){
  var m = Math.floor(Math.max(0, (now == null ? Date.now() : now) - at) / 60000);
  if(m < 1) return "just now";
  if(m < 60) return m + " min ago";
  var h = Math.floor(m / 60);
  return h < 48 ? h + (h === 1 ? " hour ago" : " hours ago") : Math.floor(h / 24) + " days ago";
}
function agoLong(ms){
  var h = Math.floor(ms / 3600000);
  return h < 1 ? Math.max(1, Math.floor(ms / 60000)) + " min" : h < 48 ? plural(h, "hour") : plural(Math.floor(h / 24), "day");
}
function clock(at){ var d = new Date(at); return d.getHours() + ":" + pad2(d.getMinutes()); }
function dayKey(at){ var d = new Date(at); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
function dayHead(at, now){
  var t = dayKey(now == null ? Date.now() : now), y = dayKey((now == null ? Date.now() : now) - 86400000), k = dayKey(at), d = new Date(at);
  return k === t ? "Today" : k === y ? "Yesterday" : WEEKDAY[d.getDay()].slice(0, 3) + " " + d.getDate() + " " + MONTH[d.getMonth()];
}
var RES = {w: ["w", "WON"], l: ["l", "LOST"], d: ["d", "DREW"]};
var lineOf = function(t){ return t.w + "–" + t.l + (t.d > 0 ? "–" + t.d : ""); };
var HOWW = {stalemate: "Dead position", forfeit: "They left the table"};
function howWord(g){
  if(g.how === "concession") return g.result === "w" ? "They conceded" : "You conceded";
  if(g.how === "forfeit") return g.result === "w" ? "They left the table" : "The clock ran out";
  if(g.how === "clock") return g.result === "d" ? "Level at Last Light" : "On the clock";
  return g.how === "stalemate" ? HOWW.stalemate : "";
}
/* the sentence under a game row: `<kind> · turn N · [won with N life]`; in the list the time of day rides the right edge, elsewhere `· <when>` ends it */
function kindWord(g, long){
  var ai = g.level === "steady" ? "Steady AI" : "Sharp AI";
  if(g.kind === "dummy") return "Training";
  if(g.kind === "daily") return "Daily";
  if(g.kind === "road") return long ? "Road · " + ai : ai;
  if(g.kind === "friend") return g.house ? "House rules" : "Friendly table";
  if(g.kind === "ranked") return "Ranked";
  return ai;
}
function rowSub(g, mode, now){
  var how = howWord(g), parts = [how && g.how !== "life" && g.result === "d" ? how : kindWord(g, mode === "list")];
  if(how && g.result !== "d") parts.push(how);
  parts.push("turn " + g.turns);
  if(mode === "list" && g.result === "w" && g.how === "life" && g.life[0] > 0) parts.push("won with " + g.life[0] + " life");
  if(mode !== "list") parts.push(ago(g.at, now));
  return parts.join(" · ");
}

/* ---------------- the store handle: ONE copy of the Circuit's local store for the page, read through DawnCircuit, written once per commit ---------------- */
var _store = null, _subs = [], _saveFailed = false;
function store(){ if(!_store && CC()) _store = CC().load(); return _store || (CC() ? CC().empty() : null); }
function notify(){ _subs.slice().forEach(function(f){ try { f(); } catch(e){} }); }
function commit(s){ _store = s; var ok = CC().save(s); _saveFailed = !ok; notify(); return ok; }
function reload(){ _store = null; notify(); }
function useStore(){
  var st = useState(0), bump = function(){ st[1](function(n){ return n + 1; }); };
  useEffect(function(){ _subs.push(bump); return function(){ _subs = _subs.filter(function(f){ return f !== bump; }); }; }, []);
  return store();
}
/* a game kept whole on this phone (ui/shelf.js, which comes on demand; its key is read here so the list can say so without it) */
var SHELF = "dawnblade.shelf.";
function kept(g){ try { return !!(root.DawnUILazy && root.DawnUILazy.can("review") && root.localStorage.getItem(SHELF + g.id)); } catch(e){ return false; } }
/* how many games this phone has numbers of (ui/sums.js), from the names of its keys: seed.hero.foe.when. The games on the shelf count too: theirs are made when the page opens */
function numbers(hero, foe){
  var seen = {}, end = new RegExp("^dawnblade\\.(?:sum|shelf)\\.(.+\\." + hero + "\\." + (foe || "[a-z0-9]+") + "\\.[a-z0-9]+)$"), n = 0;
  try { if(root.DawnUILazy && root.DawnUILazy.can("review")) Object.keys(root.localStorage).forEach(function(k){ var m = end.exec(k); if(m && !seen[m[1]]){ seen[m[1]] = 1; n++; } }); } catch(e){}
  return n;
}
/* the button that asks for them: {hero, foe, cls, onOpen(foe | null)}; whoever shows it lays ui/sums.js's page over its own frame */
function Numbers(p){
  var st = useState(null), at = st[0], set = st[1], n = numbers(p.hero, null), m = p.foe ? numbers(p.hero, p.foe) : n; if(!n) return null;
  var go = function(){ if(at === "wait") return; set("wait"); root.DawnUILazy.load("review", root).then(function(){ set(null); p.onOpen(m ? p.foe || null : null); }, function(){ set("fail"); }); };
  return html`<button class=${p.cls || "btn sec"} data-tap data-b="numbers" onClick=${go}>${at === "fail" ? "No connection. Try again" : "Your numbers"}<small>${p.foe && !m ? "none against " + first(p.foe) + " yet" : m + (m === 1 ? " game" : " games") + (p.foe ? " against " + first(p.foe) : "")}</small></button>`;
}
function wipe(){
  try { root.localStorage.removeItem(CC().KEY); root.localStorage.removeItem(CC().CACHE_KEY);
    Object.keys(root.localStorage).filter(function(k){ return k.indexOf(SHELF) === 0 || k.indexOf("dawnblade.sum.") === 0; }).forEach(function(k){ root.localStorage.removeItem(k); }); } catch(e){}
  _store = null; _net.r = null; _net.state = "idle"; notify();
}
function legacy(){ try { return CC().legacyRead(); } catch(e){ return {ai: {w: 0, l: 0, d: 0}, people: {w: 0, l: 0, d: 0}, best: {}, mine: {}}; } }

/* ---------------- the server's read (the cache, the call): `DawnServerTable.ladder`, as the classic page's SrvLadder ---------------- */
var _net = {state: "idle", r: null, at: 0, subs: []};
function readCache(){
  try { var o = JSON.parse(root.localStorage.getItem(CC().CACHE_KEY) || "null"); return o && o.v === 1 && typeof o.at === "number" ? o : null; } catch(e){ return null; }
}
/* the row just above yours on the server's ladder: {rank, rating} or null (not listed, first, or the ladder was not read) */
function aboveOf(r){
  var y = r && r.you, rows = r && r.ladder;
  if(!y || !y.listed || y.rank == null || y.rank < 2 || !rows) return null;
  var a = rows.filter(function(x){ return x.rank === y.rank - 1; })[0];
  return a && isFinite(a.rating) ? {rank: a.rank, rating: a.rating} : null;
}
function writeCache(r){
  try { root.localStorage.setItem(CC().CACHE_KEY, JSON.stringify({v: 1, at: Date.now(), you: r.you || null, mine: r.mine || null, above: aboveOf(r)})); } catch(e){}
}
function serverRoute(){
  var ST = root.DawnServerTable, S = root.DawnUISession;
  if(!ST || !S || !root.SERVER_TABLE || !S.modes(root).server) return null;
  var transport = ST.defaultTransport(root.SERVER_TABLE), who = ST.defaultIdentity(root.SERVER_TABLE, S.pageStore(root));
  var signedIn = !!who && (typeof who.known !== "function" || who.known());
  return {ST: ST, o: Object.assign({transport: transport}, signedIn ? {identity: who} : {})};
}
function netTell(){ _net.subs.slice().forEach(function(f){ try { f(); } catch(e){} }); notify(); }
/* one read of the ladder: -> Promise of the ladder, or rejects. Looking never signs anyone in. */
function ladderLoad(){
  var rt = serverRoute();
  _net.state = "loading"; netTell();
  var p = rt ? rt.ST.ladder(rt.o) : Promise.reject(new Error("no server table"));
  return p.then(function(r){ _net.r = r; _net.state = "ok"; _net.at = Date.now(); writeCache(r); netTell(); return r; },
    function(e){ _net.state = "fail"; netTell(); throw e; });
}
function useNet(){
  var st = useState(0);
  useEffect(function(){ var f = function(){ st[1](function(n){ return n + 1; }); }; _net.subs.push(f); return function(){ _net.subs = _net.subs.filter(function(g){ return g !== f; }); }; }, []);
  return _net;
}
/* what the Circuit knows of the server right now: the live read, else the cache (with its age) */
function serverNow(){
  if(_net.r) return {you: _net.r.you, mine: _net.r.mine || null, above: aboveOf(_net.r), at: _net.at, live: true};
  var c = readCache();
  return c ? {you: c.you, mine: c.mine, above: c.above || null, at: c.at, live: false} : null;
}

/* ---------------- shared parts ---------------- */
/* Back; `to` names where it goes, when one page has two ways home */
function Bk(p){ return html`<button class=${"ib dk cx-back" + (p.to ? " to" : "")} aria-label=${p.to ? "Back to " + p.to : "Back"} data-tap data-b="back" onClick=${p.onBack}>${Ic("back")}${p.to ? html`<span>${p.to}</span>` : null}</button>`; }
function Hdr(p){
  /* Back is never at the top (ALPHA §3, J10, v7.40): the header keeps the title; Back rests bottom-left, beside a screen's hub button */
  return html`<div class="hdr" style="height:60px"><h1>${p.sub ? html`<span class="sub">${p.sub}</span>` : null}${p.title}</h1></div><${Bk} onBack=${p.onBack}/>`;
}
function Seg(p){
  return html`<div class=${"cx-seg" + (p.two ? " two" : "")} role="tablist" data-b="seg" onKeyDown=${(root.DawnUIMenu || {}).tabKeys}>${p.tabs.map(function(t, i){
    return html`<button role="tab" aria-selected=${i === p.active ? "true" : "false"} class=${i === p.active ? "on" : ""} data-tap data-b=${"tab-" + t.id} onClick=${function(){ if(i !== p.active) p.onGo(t.id); }}>${t.label}</button>`; })}</div>`;
}
/* the record has two sides, each behind the door it was made at (J563): against the computer, and against people */
var TABS = {solo: [{id: "c1", label: "You"}, {id: "c2", label: "Heroes"}, {id: "c3", label: "Games"}], people: [{id: "c1", label: "You"}, {id: "c3", label: "Games"}]};
var sideOf = function(p){ return p.side === "people" ? "people" : "solo"; };
/* the head of a record page: the two sides, one tap apart (v9.92), and the side's tabs. A page only one side has goes to the other side's first */
var SIDE = {solo: "Single player", people: "Multiplayer"};
function Top(p){
  var tabs = TABS[p.side], at = tabs.map(function(t){ return t.id; }).indexOf(p.id);
  var side = function(k){ var on = p.side === k; return html`<button role="tab" aria-selected=${on ? "true" : "false"} class=${on ? "on" : ""} data-tap data-b=${"side-" + k} onClick=${function(){ if(!on) p.nav.go(TABS[k].some(function(t){ return t.id === p.id; }) ? p.id : "c1", {side: k}); }}>${SIDE[k]}</button>`; };
  return [html`<div class="hdr sides" style="height:60px"><h1 class="sub">Your record</h1><div role="tablist" aria-label="Your record" onKeyDown=${(root.DawnUIMenu || {}).tabKeys}>${side("solo")}${side("people")}</div></div>`, html`<${Bk} to=${SIDE[p.side]} onBack=${p.nav.home}/>`, html`<${Seg} two=${tabs.length === 2} tabs=${tabs} active=${at} onGo=${p.nav.go}/>`];
}
function Pips(p){
  var out = [], n = p.n | 0, names = CC().RANKS;
  for(var i = 0; i < 5; i++) out.push(html`<svg class=${"pip" + (i < n ? " on" : "")} width=${p.px} height=${p.px} viewBox="0 0 24 24"><path d="M12 2L22 12 12 22 2 12z"/></svg>`);
  return html`<span class="pips" style=${"gap:" + (p.gap == null ? 2 : p.gap) + "px"} role="img" aria-label=${"Mastery " + n + " of 5, " + names[n].toLowerCase()}>${out}</span>`;
}
function Pt(p){
  var u = art(p.k);
  return html`<span class=${"pt" + (p.cls ? " " + p.cls : "")} style=${"--s:" + (p.s || 44) + "px;" + (u ? "background-image:url(" + u + ")" : "") + (p.pos ? ";background-position:" + p.pos : "")}>${p.children}</span>`;
}
function Mv(p){
  var d = p.d, k = d > 0 ? "up" : d < 0 ? "dn" : "lv";
  return html`<span class=${"mv " + k + (p.big ? " big" : "")} role="img" aria-label=${d > 0 ? "Rating up " + d : d < 0 ? "Rating down " + (-d) : "Rating unchanged"}>${Ic(d > 0 ? "up3" : d < 0 ? "dn3" : "eq3", p.big ? 20 : 14)}<b>${d > 0 ? "+" + d : d < 0 ? "−" + (-d) : "±0"}</b></span>`;
}
function Empty(p){ return html`<div class="cx-card"><div class="empty">${p.ic ? html`<div class="glyph">${Ic(p.ic, 30)}</div>` : html`<div class="sunm"><i></i><b></b></div>`}<div class="ttl2">${p.title}</div><p class="t13" style=${"max-width:" + (p.w || 290) + "px"}>${p.text}</p></div></div>`; }
function Sheet(p){
  return html`<div class="scrimf full" data-b="scrim" onClick=${p.onClose}></div><div class="sheet cs" data-b=${p.b} style="padding:18px 16px 16px;border-radius:16px 16px 0 0">${p.children}</div>`;
}
/* one game, as C1 and C3 draw it (`mode` "recent": when = ago; "list": time of day and life left) */
function Gm(p){
  var g = p.g, r = RES[g.result], tag = g.kind === "daily" ? "Daily" : g.kind === "road" ? "Road" : null;
  var Tag = p.onClick ? "button" : "div";
  var mv = g.kind === "ranked" && g.rating ? html`<${Mv} d=${g.rating.to - g.rating.from}/>` : tag ? html`<span class="tag br">${tag}</span>` : null;
  var end = p.mode === "list" ? html`<span class="rgt">${kept(g) ? html`<svg class="kept" viewBox="0 0 24 24" role="img" aria-label="Can be watched again" data-b="kept"><path d="M8 4.5v15l12-7.5z" fill="currentColor"/></svg>` : null}${mv}<span class="tm">${clock(g.at)}</span></span>` : mv;
  return html`<${Tag} class="gm" data-tap=${p.onClick ? "" : undefined} data-b="game" onClick=${p.onClick}><span class=${"rs " + r[0]}>${r[1]}</span><span class="sp"><div class="tt">${hname(g.me)}<i>vs</i>${hname(g.foe)}</div><div class="ss">${rowSub(g, p.mode, p.now)}</div></span>${end}<//>`;
}

/* ============================================================
   C1 Your record
   ============================================================ */
/* the rating's path over the server's last games: points[i] is the rating after game i (oldest first), start before the first */
function ratingPath(you, mine){
  if(!you || !mine || !mine.length) return null;
  var rows = mine.slice(0, 10).reverse(), total = rows.reduce(function(a, x){ return a + x.change; }, 0), v = you.rating - total, pts = [v];
  rows.forEach(function(x){ v += x.change; pts.push(v); });
  return {pts: pts, from: pts[0], to: you.rating, move: total, n: rows.length};
}
function Spark(p){
  var pts = p.pts, lo = Math.min.apply(null, pts), hi = Math.max.apply(null, pts), n = pts.length - 1;
  /* where everyone starts, 1200: drawn only when the path is within 40 points of it (a far-off line would flatten the path to nothing) */
  var base = 1200 >= lo - 40 && 1200 <= hi + 40;
  if(base){ lo = Math.min(lo, 1200); hi = Math.max(hi, 1200); }
  var span = Math.max(1, hi - lo), yOf = function(v){ return 56 - (v - lo) * 48 / span; };
  var xy = pts.map(function(v, i){ return [n ? 6 + i * (341 / n) : 176, n ? yOf(v) : 32]; });
  var d = xy.map(function(a){ return a[0].toFixed(0) + "," + a[1].toFixed(0); }).join(" ");
  return html`<svg viewBox="0 0 353 64" width="100%" height="64" role="img" aria-label=${"Your rating went from " + p.from + " to " + p.to + " over your last " + n + " ranked games"}>
    ${base ? html`<line x1="6" x2="347" y1=${yOf(1200).toFixed(0)} y2=${yOf(1200).toFixed(0)} stroke="var(--ink-2)" stroke-width="1" stroke-dasharray="3 4" opacity=".7"/><text x="347" y=${(yOf(1200) - 5).toFixed(0)} text-anchor="end" font-size="13" font-family="var(--f-mono)" fill="var(--ink-1)" stroke="var(--mat-2)" stroke-width="4" paint-order="stroke">1200 · start</text>` : null}
    <polyline points=${d} fill="none" stroke="var(--brass-hi)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
    ${xy.map(function(a, i){ return html`<circle cx=${a[0].toFixed(0)} cy=${a[1].toFixed(0)} r=${i === xy.length - 1 ? 4.5 : 2.4} fill=${i === xy.length - 1 ? "var(--brass-hi)" : "var(--ink-2)"}/>`; })}</svg>`;
}
function rankedCard(p){
  var peak = CC().bests(store(), {rating: p.srv && p.srv.you && p.srv.you.games > 0 ? p.srv.you.rating : null}).peak, srv = p.srv, you = srv && srv.you, nav = p.nav, offline = p.offline, age = srv && !srv.live && Date.now() - srv.at > 600000 ? Date.now() - srv.at : 0;   /* a read under ten minutes old is as good as live: no "as of" */
  if(!you || you.games === 0){
    return html`<div class="cx-card"><div class="row"><h2 class="ct">Ranked</h2><span class="sp"></span><span class="mono i1">Not rated yet</span></div>
      <div class="row" style="margin-top:8px"><span class="nn" style="color:var(--ink-2)">1200</span><span class="sp"></span><button class="btn sec sm" style="min-width:0;padding:0 16px" data-tap data-b="see-ladder" onClick=${function(){ nav.go("c4"); }}>Ladder</button></div></div>`;
  }
  var path = ratingPath(you, srv.mine), ab = srv.above, hook = null;
  /* what is ahead, from the server's own rows alone: the player just above, or the games still owed to be listed */
  if(!offline){
    if(you.listed && you.rank === 1) hook = "You lead the ladder.";
    else if(you.listed && ab && ab.rating > you.rating) hook = html`Next: <b>#${ab.rank}</b> is <b>${plural(ab.rating - you.rating, "point")}</b> ahead of you.`;
    else if(!you.listed && you.toGo > 0) hook = (you.toGo === 1 ? "One more" : cap1(numw(you.toGo)) + " more") + " ranked " + (you.toGo === 1 ? "game" : "games") + " and you are on the ladder.";
  }
  return html`<div class="cx-card" style=${offline ? "opacity:.92" : ""} onClick=${p.onRefresh} data-b="ranked-card">
    <div class="row"><h2 class="ct">Ranked${age ? html` <span style="color:var(--ink-2)">· as of ${agoLong(age)} ago</span>` : null}</h2><span class="sp"></span>${you.listed && you.rank != null && !offline ? html`<span class="mono i1">#${you.rank}${age ? "" : " on the ladder"}</span>` : null}</div>
    <div class="row" style="margin-top:8px;align-items:flex-end"><span class="nn" aria-label=${"Rating " + you.rating}>${you.rating}</span><span class="sp"></span>
      ${path ? html`<span style="text-align:right"><${Mv} d=${path.move} big=${true}/><div class="mono" style="margin-top:6px">over ${plural(path.n, "game")}</div></span>` : null}</div>
    ${path && !offline ? html`<div style="margin-top:8px"><${Spark} pts=${path.pts} from=${path.from} to=${path.to}/></div><div class="row" style="justify-content:space-between"><span class="mono">${path.from}</span><span class="mono">${path.to}</span></div>` : null}
    ${hook ? html`<div class="nxt" data-b="next-up">${hook}</div>` : null}
    <div class="row" style="margin-top:8px"><span class="t13"><b>${you.wins}</b> won · <b>${you.losses}</b> lost${peak > you.rating ? html` · best <b>${peak}</b>` : null}${offline ? (you.listed && you.rank != null ? " · #" + you.rank + " on the ladder then" : "") : ""}</span>${offline ? null : html`<span class="sp"></span><button class="btn sec sm" style="min-width:0;padding:0 16px" data-tap data-b="ladder" onClick=${function(e){ e.stopPropagation(); nav.go("c4"); }}>Ladder</button>`}</div></div>`;
}
/* six numbers a side, the same six on both (v9.92, the user's wish): what it all came to, and the best of it. Each card's total stands on a game's own numbers
   (ui/circuit.js `lifetime`); an old game that has none is left out, and the tile says so */
function sep(n){ return String(n).replace(/\B(?=(\d{3})+$)/g, ","); }
function sixTiles(s, side){
  var b = CC().sideBests(s, side), l = CC().lifetime(s, side), no = "\u00a0", of = l.known < l.n ? "in " + plural(l.known, "game") : no, f = l.fav;
  return [
    {k: "Damage dealt", v: l.known ? sep(l.d) : null, p: l.known ? of : no},
    {k: "Damage blocked", v: l.known ? sep(l.b) : null, p: l.known ? of : no},
    {k: "Biggest hit", v: l.h || null, p: l.by || no},
    {k: "Favorite hero", v: f ? hname(f.k) : null, p: f ? plural(f.n, "game") : no, face: f && f.k},
    {k: "Best winning run", v: b.run > 0 ? b.run : null, u: b.run === 1 ? "GAME" : "GAMES", p: no},
    {k: "Fastest win", v: b.fastWin ? b.fastWin.turns : null, u: b.fastWin && b.fastWin.turns === 1 ? "TURN" : "TURNS", p: b.fastWin ? hname(b.fastWin.me) + " vs " + hname(b.fastWin.foe) : no}
  ];
}
/* THE FIELD's card (M7c): one dot per hero of yours, full when its whole row is won, ringed when it has started */
function fieldCard(p){
  var hs = heroes(), camp = CC().campaign(p.s, hs), of = function(h){ return camp.hero[h.k] || {green: 0, total: 0}; };
  return html`<button class="cx-card btnlike" style="width:100%" data-tap data-b="field-door" onClick=${function(){ p.nav.go("c7"); }}>
    <div class="row"><h2 class="ct">The field</h2><span class="sp"></span><span class="mono i1">${camp.green} of ${camp.total} won</span>${Ic("next", 20)}</div>
    <div class="dots17" style="margin-top:12px" aria-hidden="true">${hs.map(function(h){ var r = of(h); return html`<i class=${r.total && r.green === r.total ? "c" : r.green ? "n" : ""}></i>`; })}</div></button>`;
}
function C1(p){
  var nav = p.nav, side = sideOf(p), solo = side === "solo", s = useStore(), net = useNet(), ui = useState(p.sheet || null), sheet = ui[0], setSheet = ui[1], said = useState(""), msg = said[0], setMsg = said[1];
  var lg = legacy(), srv = serverNow(), offline = !solo && net.state === "fail" && !!srv && !srv.live;
  var tl = CC().tallies(s, lg, srv && srv.you ? {you: srv.you} : null), parts = solo ? [tl.ai, tl.dummy] : [tl.people, tl.ranked || {w: 0, l: 0, d: 0}];
  var sum = {w: parts[0].w + parts[1].w, l: parts[0].l + parts[1].l, d: parts[0].d + parts[1].d}, total = sum.w + sum.l + sum.d;
  var games = s.games.filter(function(g){ return CC().sideOf(g.kind) === side; }), fresh = !games.length && !total;
  var refresh = function(){ if(net.state !== "loading") ladderLoad().then(null, function(){}); };
  var recent = games.sort(function(a, b){ return b.at - a.at; }).slice(0, 5), now = Date.now();
  var copy = function(){
    var t = "DAWNBLADE-RECORD 1 " + JSON.stringify(Object.assign({}, s, {flag: undefined}));
    try { root.navigator.clipboard.writeText(t).then(function(){ setMsg("Copied"); }, function(){ setMsg("Could not copy here"); }); } catch(e){ setMsg("Could not copy here"); }
  };
  /* the games from before v9.92 get the numbers this phone still has of them, once */
  useEffect(function(){ if(CC().owed(s).length && root.DawnUILazy && root.DawnUILazy.can("review")) root.DawnUILazy.load("review", root).then(function(){ var n = root.DawnUISums.fill(store()); if(n) commit(n); }).then(null, function(){}); }, []);
  /* a side whose games are of two kinds says how many of each; one kind is the number above it already */
  var kinds = parts.every(function(t){ return t.w + t.l + t.d > 0; }) ? (solo ? ["Against the AI", "The Dummy"] : ["Friends", "Ranked"]) : [];
  var top = solo ? html`<${fieldCard} s=${s} nav=${nav}/>` : rankedCard({srv: srv, nav: nav, offline: offline, onRefresh: refresh}), body;
  if(fresh) body = html`<div class="sc" style="top:116px;bottom:76px"><div class="scin">
      <${Empty} title="Nothing on the board yet" text="Every game you finish is kept on this device." w=${290}/>${top}</div></div>
    <div class="hub"><button class="btn" data-tap data-b="play" onClick=${nav.home}>Play a game</button></div>`;
  else body = html`<div class="sc" style="top:116px;bottom:0"><div class="scin">
      ${s.flag === "unavailable" || _saveFailed || s.flag === "newer" || s.flag === "corrupt" ? html`<div class="note warn" role="status" data-b="nosave">${Ic("off", 22)}<div class="t13">${s.flag === "newer" ? "A newer version of the game owns this record, so this page will not change it." : s.flag === "corrupt" ? "The record kept on this device could not be read, so it starts empty here." : "This phone is not letting the game save. Your record will not be kept after you close the page."}</div></div>` : null}
      ${offline ? html`<div class="note warn" role="status">${Ic("off", 22)}<div><div class="ttl3" style="font-size:16px;line-height:18px">Showing your ranked games as of ${agoLong(Date.now() - srv.at)} ago</div><div class="t13" style="margin-top:3px">The server is not answering right now. Everything else here is kept on this device and is current.</div><button class="link2" style="margin-top:2px;padding:0" data-tap data-b="retry" onClick=${refresh}>Try again</button></div></div>` : null}
      ${top}
      <div class="cx-card" style=${"padding:14px 0 " + (kinds.length ? "4px" : "6px")}><div class="row" style="padding:0 14px 8px"><h2 class="ct">The record</h2><span class="sp"></span><span class="mono i1">${plural(total, "game")}</span></div>
        <div class="row" style="padding:0 14px 10px;gap:18px"><span><span class="nn m">${sum.w}</span><div class="mono">won</div></span><span><span class="nn m">${sum.l}</span><div class="mono">lost</div></span><span><span class="nn m">${sum.d}</span><div class="mono">drawn</div></span></div>
        ${kinds.map(function(k, i){ return html`<div class="rowl"><span class="k">${k}</span><span class="v">${lineOf(parts[i])}</span></div>`; })}</div>
      <div class="tiles" data-b="six">${sixTiles(s, side).map(function(t){
        return html`<div class="tile2"><span class="mono">${t.k}</span><b class=${t.face ? "fav" : ""}>${t.v != null ? t.v : "–"}${t.v != null && t.u ? html`<small>${t.u}</small>` : null}</b><p>${t.p}</p>${t.face ? html`<${Pt} k=${t.face} s=${34} cls="you" pos="50% 18%"/>` : null}</div>`; })}</div>
      <div><div class="row" style="padding:2px 4px 0"><h2 class="ct">Recent games</h2><span class="sp"></span><button class="link2" data-tap data-b="all-games" onClick=${function(){ nav.go("c3"); }}>All games ${Ic("next", 18)}</button></div>
        <div class="lst">${recent.length ? recent.map(function(g){ return html`<${Gm} g=${g} mode="recent" now=${now}/>`; }) : html`<div class="gm"><span class="sp"><div class="ss">Nothing yet</div></span></div>`}</div></div>
      ${solo ? html`<div class="cx-card" style="padding:12px 14px"><div class="t13" style="margin-bottom:8px">Kept on this device. Ranked games, by the server.</div>
        <div class="row" style="gap:10px"><button class="btn sec sm sp" style="min-width:0" data-tap data-b="save" onClick=${function(){ setMsg(""); setSheet("manage"); }}>${Ic("copy", 20)}Save a copy</button><button class="btn sec sm dng sp" style="min-width:0" data-tap data-b="erase" onClick=${function(){ setSheet("erase"); }}>${Ic("trash", 20)}Erase</button></div></div>` : null}</div></div>`;
  return html`<div class="scr cx c1" data-b="c1" data-side=${side}><${Sprite}/><div class="frame">
    <${Top} side=${side} id="c1" nav=${nav}/>
    <div class="vw">${body}
      ${sheet === "manage" ? html`<${Sheet} b="manage-sheet" onClose=${function(){ setSheet(null); }}><div class="ttl2">Save a copy</div>
        <p class="t13" style="margin-top:8px;color:var(--ink-1);font-size:15px;line-height:21px">Copies your whole record as plain text. Paste it into a note to keep it, or to move to another device later. It holds heroes, results and dates, no names.</p>
        <button class="btn" style="width:100%;margin-top:16px" data-tap data-b="copy" onClick=${copy}>${msg || "Copy my record"}</button><button class="btn sec" style="width:100%;margin-top:10px" data-tap data-b="not-now" onClick=${function(){ setSheet(null); }}>Not now</button><//>` : null}
      ${sheet === "erase" ? html`<${Sheet} b="erase-sheet" onClose=${function(){ setSheet(null); }}><div class="ttl2">Erase your record?</div>
        <p class="t13" style="margin-top:8px;color:var(--ink-1);font-size:15px;line-height:21px">This clears every game, mark and daily result kept on this device, games with friends too. Ranked games and your rating are kept by the server and stay. This cannot be undone.</p>
        <button class="btn" style="width:100%;margin-top:16px" data-tap data-b="keep" onClick=${function(){ setSheet(null); }}>Keep my record</button>
        <button class="btn sec dng" style="width:100%;margin-top:10px" data-tap data-b="erase-all" onClick=${function(){ wipe(); setSheet(null); }}>Erase everything</button><//>` : null}
    </div></div></div>`;
}

/* ============================================================
   C2 Heroes and mastery
   ============================================================ */
/* a hero's own W-L-D against the computer (J563; the folded counts included): its games with people stand behind Multiplayer */
function heroLine(s, k){
  var t = {w: 0, l: 0, d: 0}, solo = function(kind){ return CC().sideOf(kind) === "solo"; };
  s.games.forEach(function(g){ if(g.me === k && !g.house && solo(g.kind)) t[g.result]++; });
  Object.keys(s.folded || {}).filter(solo).forEach(function(kind){ var c = s.folded[kind][k]; if(c){ t.w += c.w; t.l += c.l; t.d += c.d; } });
  return t;
}
function heroRows(s){
  var hs = heroes();
  var rows = hs.map(function(h, i){ var m = CC().mastery(s, h.k, hs), ln = heroLine(s, h.k); return {h: h, i: i, m: m, ln: ln, n: ln.w + ln.l + ln.d}; });
  rows.sort(function(a, b){ return (b.n - a.n) || (a.i - b.i); });
  return rows;
}
function sheetSentence(m, k){
  var left = m.n - m.beat, nx = m.next;
  if(!nx) return html`<b>Every foe beaten</b> with ${first(k)} against the Sharp AI. This is the Dawnblade.`;
  var goal = m.rank < 3 ? m.need.proven : nx.need, more = Math.max(0, goal - m.beat), word = m.rank < 3 ? "Proven" : cap1(nx.name.toLowerCase());
  return html`<b>${m.beat} of ${m.n}</b> foes beaten with ${first(k)} against the Sharp AI. <b>${more} more</b> for ${word}.`;
}
function C2(p){
  var nav = p.nav, s = useStore(), ui = useState(p.sheet || null), sel = ui[0], setSel = ui[1], hs = heroes(), nu = useState(null), nums = nu[0], setNums = nu[1];
  var rows = heroRows(s), tried = rows.filter(function(r){ return r.n > 0; }).length, proven = rows.filter(function(r){ return r.m.rank >= 3; }).length;
  var row = function(r, plain){
    var h = r.h, none = r.n === 0;
    var inner = html`<${Pt} k=${h.k}/><span class="sp" style="text-align:left"><div class="ttl3">${shortOf(h)}</div>${plain ? null : html`<div class="mono" style="margin-top:2px">${h.cls}</div>`}
      <div class="row" style="gap:8px;margin-top:5px"><${Pips} n=${r.m.rank} px=${12} gap=${2}/>${r.m.rank >= 1 ? html`<span class="mono br">${plain ? cap1(CC().RANKS[r.m.rank].toLowerCase()) : CC().RANKS[r.m.rank]}</span>` : null}</div></span>`;
    if(plain) return html`<div class="hrow none">${inner}</div>`;
    return html`<button class=${"hrow" + (none ? " none" : "")} data-tap data-b=${"hero-" + h.k} onClick=${function(){ setSel(h.k); }}>${inner}
      ${none ? null : html`<span style="text-align:right"><div class="ttl2" style="font-size:24px">${lineOf(r.ln)}</div><div class="mono">${r.m.beat} of ${r.m.n}<i class="wd"> foes</i></div></span>`}${Ic("next", 20)}</button>`;
  };
  var empty = tried === 0;
  var sh = sel ? rows.filter(function(r){ return r.h.k === sel; })[0] : null;
  var sheet = null;
  if(sh){
    var m = sh.m, h = sh.h, beat = (s.marks.beat[h.k] || []), nextFoe = (hs.filter(function(x){ return beat.indexOf(x.k) < 0; })[0] || {}).k;
    var th = [["Sparred", "1 game"], ["Blooded", "1 win"], ["Proven", m.need.proven + " foes"], ["Master", m.need.master + " foes"], ["Dawnblade", m.need.dawnblade + " foes"]];
    sheet = html`<div class="scrimf full" data-b="scrim" onClick=${function(){ setSel(null); }}></div>
      <div class="sheet cs f3 pk" data-b="hero-sheet" style="top:92px;overflow:hidden">
        <div class="ban" style=${"height:150px;background-size:140% auto;background-position:50% 22%;" + (art(h.k) ? "background-image:url(" + art(h.k) + ")" : "")}><button class="ib dk" aria-label="Close" data-tap data-b="sheet-close" onClick=${function(){ setSel(null); }}>${Ic("x")}</button></div>
        <div class="bshade" style="height:150px;inset:0 0 auto 0;background:linear-gradient(to top,var(--mat-3) 0,rgba(32,43,48,.6) 24%,transparent 58%)"></div>
        <div class="bn" style="top:92px;bottom:auto"><b>${shortOf(h)}</b><span class="mono" style="color:var(--ink-1)">${h.cls} · Chapter ${h.ch}</span></div>
        <div class="sc" style="position:absolute;left:0;right:0;top:154px;bottom:86px"><div style="padding:6px 16px 16px">
          <div class="row" style="gap:10px"><${Pips} n=${m.rank} px=${26} gap=${4}/><span class="ttl2" style="font-size:26px;line-height:26px">${cap1(m.name.toLowerCase())}</span><span class="sp"></span><span class="ttl2" style="font-size:22px">${sh.n ? lineOf(sh.ln) : "–"}</span></div>
          <div class="thr">${th.map(function(t, i){ return html`<span class=${m.rank >= i + 1 ? "on" : ""}>${t[0]}<small>${t[1]}</small></span>`; })}</div>
          <p class="t13" style="margin-top:8px;font-size:14px;line-height:19px">${sheetSentence(m, h.k)}</p>
          <${Numbers} key=${h.k} hero=${h.k} cls="btn sec nums-b" onOpen=${function(){ setNums(h.k); }}/>
          <div class="mono" style="margin:14px 0 8px">Your book · a tick means beaten</div>
          <div class="fg">${hs.map(function(x){
            var done = beat.indexOf(x.k) >= 0;
            return html`<div class=${"f" + (done ? "" : " no")}><${Pt} k=${x.k}>${done ? html`<span class="ck"><svg><use href="#fl-i-check"/></svg></span>` : null}<//><span class="mono">${x.k === h.k ? "Mirror" : first(x.k)}</span></div>`; })}</div></div></div>
        <div class="sitbar"><button class="btn" style="width:100%;max-width:370px" data-tap data-b="sit" onClick=${function(){ nav.sitAs(h.k, nextFoe && nextFoe !== h.k ? nextFoe : null); }}>Sit down as ${first(h.k)}</button></div></div>`;
  }
  return html`<div class="scr cx c2 f3" data-b="c2"><${Sprite}/><div class="frame">
    <${Top} side="solo" id="c2" nav=${nav}/>
    <div class="vw">
      ${empty ? html`<div class="sc" style="top:114px;bottom:70px"><div class="scin"><${Empty} ic="heroes" title="Pick your first hero" text="Beat every deck with one hero." w=${300}/>
          <div class="lst">${rows.map(function(r){
            var h = r.h;
            return html`<button class="hrow" data-tap data-b=${"hero-" + h.k} onClick=${function(){ nav.sitAs(h.k, null); }}><${Pt} k=${h.k}/><span class="sp" style="text-align:left"><div class="ttl3">${shortOf(h)}</div><div class="mono" style="margin-top:2px">${h.cls}</div></span><span class="try">Try one</span>${Ic("next", 20)}</button>`; })}</div></div></div>`
        : html`<div class="sc" style="top:152px;bottom:70px"><div class="lst flat">${rows.map(function(r){ return row(r, false); })}</div><div class="dayh" style="height:40px;align-items:center;justify-content:center"></div></div>
          <div style="position:absolute;left:var(--gut);right:var(--gut);top:114px;height:30px;display:flex;align-items:center" class="row"><span class="mono i1">${tried} of ${hs.length} played · ${proven} proven</span></div>`}
      ${sheet}
    </div>${nums ? html`<${root.DawnUISums.Page} hero=${nums} onClose=${function(){ setNums(null); }}/>` : null}</div></div>`;
}

/* ============================================================
   C3 Games
   ============================================================ */
/* a side's chips: a kind it always has, and one from before only where such a game is still kept */
var FILTERS = {solo: [["all", "All"], ["daily", "Daily"], ["road", "Road", 1], ["dummy", "Dummy", 1]], people: [["all", "All"], ["friend", "Friends"], ["ranked", "Ranked"]]};
var NOUN = {friend: "games with friends", daily: "daily games", road: "road games", dummy: "Dummy games"};
/* the server's last ten as game-shaped rows, with the local receipts the server list already holds shown once (same two heroes, same result, within 120 s) */
function rankedRows(s, srv){
  var mine = srv && srv.mine ? srv.mine : [], R = {won: "w", lost: "l", drew: "d"};
  var rows = mine.map(function(x){ return {src: "srv", at: x.at, g: {id: "srv" + x.at, at: x.at, kind: "ranked", me: x.hero, foe: x.foeHero, result: R[x.result], how: x.how, turns: 0, life: [0, 0], first: 0, rating: {from: 0, to: x.change}, change: x.change}, name: x.foe}; });
  s.games.filter(function(g){ return g.kind === "ranked"; }).forEach(function(g){
    var dup = rows.some(function(r){ return r.g.me === g.me && r.g.foe === g.foe && r.g.result === g.result && Math.abs(r.at - g.at) <= 120000; });
    if(!dup) rows.push({src: "loc", at: g.at, g: g, change: g.rating ? g.rating.to - g.rating.from : 0});
  });
  return rows.sort(function(a, b){ return b.at - a.at; });
}
function C3(p){
  var nav = p.nav, side = sideOf(p), s = useStore(), net = useNet(), ui = useState(p.filter || "all"), f = ui[0], setF = ui[1];
  var lim = useState(40), limit = lim[0], setLimit = lim[1], det = useState(p.detail || null), detail = det[0], setDetail = det[1];
  var now = Date.now(), srv = serverNow();
  var own = s.games.filter(function(g){ return CC().sideOf(g.kind) === side; });
  var list = f === "ranked" ? null : own.filter(function(g){ return f === "all" || g.kind === f; }).sort(function(a, b){ return b.at - a.at; });
  var rr = f === "ranked" ? rankedRows(s, srv) : null;
  var more = function(e){ var el = e.currentTarget; if(list && limit < list.length && el.scrollHeight - el.scrollTop - el.clientHeight < 240) setLimit(limit + 40); };
  var shown = list ? list.slice(0, limit) : [], groups = [];
  shown.forEach(function(g){ var h = dayHead(g.at, now), last = groups[groups.length - 1]; if(last && last.h === h) last.g.push(g); else groups.push({h: h, g: [g]}); });
  var emptyText = f === "all" ? ["The first line is waiting", "Every game you finish lands here."]
    : f === "ranked" ? ["No ranked games yet", "Ranked is where they come from."] : ["No " + NOUN[f] + " yet", "Play one."];
  var none = f === "ranked" ? !rr.length : !list.length;
  var body;
  if(none) body = html`<div class="sc" style="top:164px;bottom:76px"><div class="scin"><${Empty} ic="pad" title=${emptyText[0]} text=${emptyText[1]}/></div></div><div class="hub"><button class="btn" data-tap data-b="play" onClick=${nav.home}>Play a game</button></div>`;
  else if(f === "ranked") body = html`<div class="sc" style="top:164px;bottom:0"><div class="scin" style="padding-top:0"><div class="note" style="margin-top:2px">${Ic("heroes", 22)}<div class="t13">The server keeps your last <b>ten</b> ranked games. Older ones count in your rating but cannot be listed.</div></div>
      <div class="lst">${rr.map(function(r){
        var g = r.g, how = r.src === "srv" ? cap1(r.g.how === "life" ? "on life" : r.g.how === "stalemate" ? "a dead position" : r.g.how === "clock" ? howWord(g) : r.g.how === "concession" ? (g.result === "w" ? "they conceded" : "you conceded") : g.result === "w" ? "they left the table" : "the clock ran out") : howWord(g) || "On life";
        var d = r.change;
        return html`<button class="gm" data-tap data-b="game" onClick=${function(){ setDetail(r.src === "loc" ? g.id : null); }}><span class=${"rs " + RES[g.result][0]}>${RES[g.result][1]}</span><span class="sp"><div class="tt">${hname(g.me)}<i>vs</i>${hname(g.foe)}</div><div class="ss">${how}${r.name ? " · " + r.name : ""} · ${ago(r.at, now)}</div></span><${Mv} d=${d}/></button>`; })}</div></div></div>`;
  else body = html`<div class="sc" onScroll=${more} style="top:164px;bottom:0">${groups.map(function(gr){ return html`<div class="dayh">${gr.h}</div><div class="lst flat">${gr.g.map(function(g){ return html`<${Gm} g=${g} mode="list" now=${now} onClick=${function(){ setDetail(g.id); }}/>`; })}</div>`; })}
      <div class="dayh" style="justify-content:center;height:56px;align-items:center">${list.length > limit ? "Older games load as you scroll" : ""}</div></div>`;
  var dg = detail ? s.games.filter(function(g){ return g.id === detail; })[0] : null, sheet = null;
  if(dg){
    var seeded = !!dg.seed && dg.kind !== "friend" && dg.kind !== "ranked" && dg.kind !== "dummy",   /* a Dummy game (before T1) stays a record: play.html no longer seats the Dummy */
        firstName = dg.first ? "You" : hname(dg.foe);
    var rows2 = [["How it ended", dg.result === "d" ? howWord(dg) || "A draw" : dg.result === "w" ? "You won" + (dg.how === "life" ? " on life" : ", " + howWord(dg).toLowerCase()) : (dg.how === "life" ? "You lost on life" : howWord(dg))], ["Turns", String(dg.turns)],
      ["Life at the end", "You " + dg.life[0] + " · " + hname(dg.foe) + " " + dg.life[1]], ["Who went first", (dg.first ? "You" : hname(dg.foe)) + (dg.seed ? ", by the coin" : "")],
      ["Opponent", dg.kind === "dummy" ? "The Dummy" : dg.kind === "friend" ? "A friend" + (dg.house ? ", by house rules" : "") : dg.level === "steady" ? "The Steady AI" : "The Sharp AI"]];
    sheet = html`<${Sheet} b="detail-sheet" onClose=${function(){ setDetail(null); }}><div style="padding:0">
      <div class="row"><span class=${"rs " + RES[dg.result][0]}>${RES[dg.result][1]}</span><span style="margin-left:12px"><div class="ttl2">${hname(dg.me)} <span style="color:var(--ink-2)">vs</span> ${hname(dg.foe)}</div><div class="mono" style="margin-top:3px">${kindWord(dg, true)} · ${clock(dg.at)}</div></span></div>
      <div style="margin-top:8px">${rows2.map(function(r){ return html`<div class="rowl" style="padding:0"><span class="dl sp"><span class="k">${r[0]}</span><span class="v">${r[1]}</span></span></div>`; })}</div>
      ${kept(dg) ? html`<button class="btn" style="width:100%;margin-top:14px" data-tap data-b="look-back" onClick=${function(){ nav.lookBack(dg); }}>Look back</button><p class="hint kept-say" style="text-align:center;margin-top:8px">Numbers, highlights, the replay. The last 30 are kept.</p>` : null}
      ${seeded ? html`<button class=${kept(dg) ? "btn sec" : "btn"} style="width:100%;margin-top:14px" data-tap data-b="replay" onClick=${function(){ nav.replay(dg); }}>Play this deal again</button><p class="hint" style="text-align:center;margin-top:8px">Same decks, same shuffle, same coin. A practice game: it does not change your record.</p>` : null}
      <button class="btn sec" style="width:100%;margin-top:10px" data-tap data-b="close" onClick=${function(){ setDetail(null); }}>Close</button></div><//>`;
  }
  return html`<div class="scr cx c3" data-b="c3" data-side=${side}><${Sprite}/><div class="frame">
    <${Top} side=${side} id="c3" nav=${nav}/>
    <div class="vw"><div class="fchips" role="tablist" onKeyDown=${(root.DawnUIMenu || {}).tabKeys}>${FILTERS[side].filter(function(x){ return !x[2] || own.some(function(g){ return g.kind === x[0]; }); }).map(function(x){ return html`<button role="tab" aria-selected=${f === x[0] ? "true" : "false"} class=${"fc" + (f === x[0] ? " on" : "")} data-tap data-b=${"chip-" + x[0]} onClick=${function(){ setF(x[0]); setLimit(40); }}>${x[1]}</button>`; })}</div>
      ${body}${sheet}</div></div></div>`;
}

/* ============================================================
   C4 The ladder
   ============================================================ */
function daysLeft(to){ var n = Math.ceil((to - Date.now()) / 86400000); return n > 1 ? n + " days left" : "the last day"; }
var LAD_END = {life: "Won on life", concession: "They conceded", forfeit: "They left the table", stalemate: "A dead position", clock: "On the clock"};
/* the first season has a name of its own (user, 2026-12-31) */
function seasonName(n){ return n === 1 ? "Alpha season" : "Season " + n; }
function C4(p){
  var nav = p.nav, net = useNet(), ui = useState(p.tab || "standings"), tab = ui[0], setTab = ui[1], s = useStore(), inf = useState(!!p.info), info = inf[0], setInfo = inf[1];
  useEffect(function(){ ladderLoad().then(null, function(){}); }, []);
  /* SEASONS (B9): the server names the running one with its list; one that is over is read when it is looked at, and stays read (it can not change) */
  var ps = useState(null), past = ps[0], os = useState({}), old = os[0], live = net.r && net.r.season, final = past != null;
  var look = function(n){
    var rt = serverRoute(), put = function(v){ os[1](function(o){ var x = Object.assign({}, o); x[n] = v; return x; }); };
    if(live && n === live.n) return ps[1](null);
    ps[1](n); setTab("standings"); if(old[n] && old[n].ladder) return; put(null); (rt ? rt.ST.ladder(Object.assign({season: n}, rt.o)) : Promise.reject(new Error("no server table"))).then(put, function(){ put({fail: true}); });
  };
  var at = final ? past : live ? live.n : 0, turn = function(d, on){ return html`<button class=${"inf" + (d > 0 ? " fwd" : "")} aria-label=${d < 0 ? "The season before" : "The season after"} disabled=${!on} data-tap data-b=${d < 0 ? "season-back" : "season-on"} onClick=${function(){ look(at + d); }}>${Ic("back", 22)}</button>`; };
  var r = net.r, state = net.state === "ok" && r ? "ok" : net.state === "fail" ? "fail" : net.state === "loading" || net.state === "idle" ? "loading" : "ok";
  if(final){ r = old[past]; state = r && r.fail ? "fail" : r ? "ok" : "loading"; }
  var again = function(){ if(final) look(past); else ladderLoad().then(null, function(){}); };
  var tabs = [{id: "standings", label: "Standings"}, {id: "latest", label: "Latest games"}];
  var note = function(){ if(live) return html`<div class="lnote seas" data-b="season">${turn(-1, at > 0)}<span class="t13" data-b="lnote"><b>${seasonName(at)}</b> · ${final ? "final" : daysLeft(live.to)}</span>${turn(1, at < live.n)}<button class="inf" aria-label="How the ladder works" data-tap data-b="info" onClick=${function(){ setInfo(true); }}>${Ic("info", 24)}</button></div>`;
    return html`<div class="lnote"><span class="t13" data-b="lnote">${r ? html`Ranked tables only · the best <b>${r.cap}</b> by rating` : "Ranked tables only"}</span><button class="inf" aria-label="How the ladder works" data-tap data-b="info" onClick=${function(){ setInfo(true); }}>${Ic("info", 24)}</button></div>`; };
  var you = r && r.you, body;
  /* a season ended among the first three stays with a player for good */
  var won = function(){ var f = (you && you.finishes) || []; return f.length ? html`<p class="t13 fins" data-b="finishes">${f.map(function(x){ return html`<span><b>${["1st", "2nd", "3rd"][x.rank - 1]}</b> in ${x.n === 1 ? "the " : ""}${seasonName(x.n)}</span>`; })}</p>` : null; };
  var place = function(){
    if(!r || final) return null;
    if(you && you.listed) return html`<div class="cx-card lead" style="margin:0"><div class="row"><h2 class="ct br">Your place</h2><span class="sp"></span><span class="mono i1">${you.wins} won · ${you.losses} lost</span></div>
      <div class="row" style="margin-top:6px;gap:14px"><span class="nn m" aria-label=${"Number " + you.rank}>#${you.rank}</span><span class="sp"></span><span class="nn m" aria-label=${"Rating " + you.rating}>${you.rating}</span></div>${won()}</div>`;
    if(you && you.toGo > 0) return html`<div class="cx-card lead"><div class="row"><h2 class="ct br">Your place</h2><span class="sp"></span><span class="mono i1">Rated, not yet listed</span></div>
      <div class="row" style="margin-top:6px;gap:14px"><span class="ttl2" style="font-size:28px;line-height:30px">${you.toGo} more ${you.toGo === 1 ? "game" : "games"}</span><span class="sp"></span><span class="nn m" aria-label=${"Rating " + you.rating}>${you.rating}</span></div>
      <p class="t13" style="margin-top:6px">${you.games > 0 ? "Rated after " + plural(you.games, "ranked game") + ". " : ""}${you.toGo === 1 ? "One more" : cap1(numw(you.toGo)) + " more"} and you are on the ladder.</p>${won()}</div>`;
    if(you) return html`<div class="cx-card"><div class="row"><h2 class="ct">Your place</h2><span class="sp"></span><span class="mono i1">Not listed yet</span></div><p class="t13" style="margin-top:8px">You have played ${plural(you.games, "ranked game")}. Choose a player name and you are on the ladder.</p></div>`;
    return html`<div class="cx-card"><div class="row"><h2 class="ct">Your place</h2><span class="sp"></span><span class="mono i1">Not rated yet</span></div>
      <p class="t13" style="margin-top:8px">Anyone can read the ladder. To be on it, open a ranked table, choose a player name and play ${r.floor} ranked games. You start at 1200.</p>
      <button class="btn sec sm" style="margin-top:10px;width:100%" data-tap data-b="find" onClick=${nav.findOpponent}>Find an opponent</button></div>`;
  };
  var nm = function(h){ return hname(h); };
  if(state === "loading") body = html`<div class="sc" style="top:156px;bottom:0"><div class="scin" style="padding-top:0"><div class="mono br" style="text-align:center;padding:10px 0 4px" data-b="loading">Reading the ladder<span class="dots"><i></i><i></i><i></i></span></div>
      <div class="lst">${[120, 143, 166, 189, 142, 165, 188, 141].map(function(w, i){ return html`<div class="lr"><span class="rk" style="color:var(--rail)">${i + 1}</span><span class="sp"><div class="skel" style=${"width:" + w + "px"}></div><div class="skel" style="width:150px;height:10px;margin-top:8px;opacity:.6"></div></span><div class="skel" style="width:56px;height:22px"></div></div>`; })}</div></div></div>`;
  else if(state === "fail") body = html`<div class="sc" style="top:156px;bottom:76px"><div class="scin" style="padding-top:0"><div class="note warn" role="alert" data-b="fail">${Ic("off", 22)}<div><div class="ttl3" style="font-size:16px;line-height:18px">The ladder is not answering</div><div class="t13" style="margin-top:3px">Your record is safe on this device. You can still play.</div></div></div></div></div>
      <div class="hub two"><button class="btn sec" data-tap data-b="retry" onClick=${again}>Try again</button></div><div class="hub"><button class="btn" data-tap data-b="play" onClick=${nav.toPlay}>Play</button></div>`;
  else if(final && !r.ladder.length) body = html`<div class="sc" style="top:156px;bottom:0"><div class="scin" style="padding-top:0"><${Empty} ic="ladder" title="Nobody was listed" text=${(past === 1 ? "The " : "") + seasonName(past) + " ended with no player at " + r.floor + " ranked games."}/></div></div>`;
  else if(tab === "standings" && r.ladder.length === 0) body = html`<div class="sc" style="top:156px;bottom:0"><div class="scin" style="padding-top:0"><${Empty} ic="ladder" title="No one is on the ladder yet" text=${"Be the first: play " + r.floor + " ranked games and your name stands at the top."}/></div></div>
      <div class="hub"><button class="btn" data-tap data-b="find" onClick=${nav.findOpponent}>Find an opponent</button></div>`;
  else if(tab === "standings") body = html`<div class="sc" style="top:156px;bottom:0"><div class="scin" style="padding-top:0">${place()}
      <div class="lst">${r.ladder.map(function(x){
        var me = you && you.listed && you.rank === x.rank;
        return html`<div class=${"lr" + (x.rank <= 3 ? " top" : "") + (me ? " me" : "")} data-b="row"><span class="rk">${x.rank}</span><span class="sp"><div class="nm2">${x.name}${me ? html`<span class="you2">YOU</span>` : null}</div><div class="mono">${x.wins} won · ${x.losses} lost${x.draws > 0 ? " · " + x.draws + " drawn" : ""}</div></span><span class="rt">${x.rating}</span></div>`; })}</div></div></div>`;
  else body = html`<div class="sc" style="top:156px;bottom:0"><div class="scin" style="padding-top:0">${place()}
      <div class="lst">${r.recent.length ? r.recent.map(function(x){
        var a = (x.names[0] || "A player") + " (" + nm(x.heroes[0]) + ")", b = (x.names[1] || "A player") + " (" + nm(x.heroes[1]) + ")";
        return html`<div class="lg" data-b="latest">${x.winner === null ? html`${a} and ${b} drew` : x.winner === 0 ? html`<b>${a}</b> beat ${b}` : html`<b>${b}</b> beat ${a}`}<small>${LAD_END[x.how] || "Played"} · ${ladAgo(x.at)}</small></div>`; })
        : html`<div class="lg">No games yet.</div>`}</div></div></div>`;
  return html`<div class="scr cx c4" data-b="c4"><${Sprite}/><div class="frame">
    <${Hdr} title="The ladder" onBack=${nav.back}/>
    <div class="vw"><${Seg} two=${true} tabs=${tabs} active=${tab === "standings" ? 0 : 1} onGo=${function(t){ if(t !== "standings") ps[1](null); setTab(t); }}/>${note()}${body}
      ${info ? html`<${Sheet} b="info-sheet" onClose=${function(){ setInfo(false); }}><div class="ttl2">How the ladder works</div>
        <p class="t13" style="margin-top:8px;color:var(--ink-1);font-size:15px;line-height:21px">Ranked server tables only: friendly tables never count. ${r ? html`The best <b>${r.cap}</b> by rating are listed; a player name and <b>${r.floor}</b> ranked games put you on it.` : "A player name and a few ranked games put you on it."} Everything here is read from the server.${live ? " A season is three months. When a new one begins, your rating starts halfway between where it stood and 1200, and your games count from nothing." : ""}</p>
        <button class="btn" style="width:100%;margin-top:16px" data-tap data-b="info-close" onClick=${function(){ setInfo(false); }}>Got it</button><//>` : null}</div></div></div>`;
}

return {C1: C1, C2: C2, C3: C3, C4: C4,
  store: store, commit: commit, reload: reload, wipe: wipe, legacy: legacy, useStore: useStore, readCache: readCache, ladderLoad: ladderLoad, serverNow: serverNow, serverRoute: serverRoute, net: function(){ return _net; },
  ago: ago, ladAgo: ladAgo, agoLong: agoLong, clock: clock, dayHead: dayHead, rowSub: rowSub, ratingPath: ratingPath, heroRows: heroRows, sixTiles: sixTiles, sep: sep, rankedRows: rankedRows,
  numbers: numbers, Numbers: Numbers,
  parts: {html: html, Sprite: Sprite, Ic: Ic, Hdr: Hdr, Seg: Seg, Pips: Pips, Pt: Pt, Mv: Mv, Empty: Empty, Sheet: Sheet, Gm: Gm, hname: hname, first: first, short: shortOf, heroOf: heroOf, art: art, plural: plural, numw: numw, cap1: cap1, lineOf: lineOf,
    WEEKDAY: WEEKDAY, MONTH: MONTH, useStore: useStore, useNet: useNet}};
});
