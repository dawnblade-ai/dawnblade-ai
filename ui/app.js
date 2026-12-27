/* ============================================================
   ui/app.js — DawnUIApp: the screen router (README step 7). Title -> ways -> hero -> sit down -> TABLE -> result, and the
   menu, the pad and the thinking chip over the table.  boot.js calls `mount(el)` once the phone contract is set.

     F1 Title   SINGLE PLAYER opens the select, MULTIPLAYER Ways filtered to two phones + online (Alpha M7b; Q12's straight-to-F4 retired);
                the WHO chip opens WHO; a raw first visit passes WHO once on its way to either (`gate`); the gear opens the menu (sound, speed)
     WHO        ui/select.js `Who` (name, public id, backup) · SEL ui/select.js `Select` (every portrait, your order; FIGHT / RANDOM UNBEATEN -> F4
                with ctx {kind: "camp"}: "You chose", no coin; F4's Back and halves come back here)
     F2 Ways    F3 Heroes (the grid and the peek)   F4 Sit down (you below, them above, the coin)   F9 Waiting (?screen=f9&v=...)
     TABLE      DawnUITable.Live on a ui/session.js local session; over it: F8 menu (the hub's dots), F6 pad (the hub's pad button
                or a tap on the bout), F9 "thinking" chip, F7 result (the KO word, then the result pad)
     SHARED     a game sent as a link (#g=, ui/send.js `Page`): its guest watches it, plays it, or goes on to the title
     URL        ?hero=&foe=&seed=&first=&pace= opens the TABLE at once (drives, links); ?screen=f1|f2|f3|f4|f9|sel|who opens a screen (&step=foe for sel)
                (&v= for f9, &peek=<hero> for f3); nothing in the URL opens the title.
   BACK TO YOUR TABLE (docs/crescendo/SCREENS-REJOIN.md): a server table's seat key lives in this phone's store ("dawnblade.srv.<CODE>", written by
     engine/servertable.js); the title offers the newest one back, F9 "rejoin" reaches the table with the session's `server-reclaim`, and only a table
     that answered and replayed its game puts the player on the TABLE. A dropped link over a live table is said in words (`DawnUITable` is untouched).
   A failed deal is said on screen, in words. `DawnUIApp.session()` is the live session (drives reach it there);
   `DawnUIApp.director()` is the ONE animation director the flow screens use (the speed setting reaches it).
   The table's hub dots and pad button (and a tap on the bout) reach this router through DawnUITable.Live's onMenu / onPad props.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIApp = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

/* THE TITLE FIRST (V7): this file runs while the engine is still arriving (play.html's `defer` tags). The title, the hero select and WHO
   need none of it; every other screen waits for `arrived`, which the page itself says (DOMContentLoaded: every deferred script
   has run). A page that is already parsed (a drive, a drill, no document) has everything. */
const EARLY = /^(f1|sel|who|fail|about)$/;
let arrived = !(root.document && root.document.readyState === "loading");
const onArrive = [];
if(!arrived) root.document.addEventListener("DOMContentLoaded", () => { arrived = true; onArrive.splice(0).forEach(f => f()); });
/* the ends of the load chain: a file that never came takes the files that read it with it */
const whole = () => !!(root.DAWN_POOL && root.DawnJudge && root.DawnSparring && root.DawnLocal && root.DawnUITable && root.DawnUITableScreen && root.DawnUIAnnounce && root.DawnUIMenu);

let director = null, audioOn = false, warmed = null;

function dir(){
  if(director) return director;
  const D = root.DawnUIDirector;
  if(!D) return null;
  director = D.create({root: root.document, speed: root.DawnUIFlow.store(root.DawnUIFlow.K_SPEED) || "standard"});
  if(root.DawnUITune) root.DawnUITune.apply(director);
  return director;
}
function sound(){
  if(audioOn || !root.DawnUIAudio) return;
  audioOn = true;
  try { root.DawnUIAudio.init(); } catch(e){}
}

/* a screen the engine draws, asked for before the engine is here */
function Dealing(p){
  const html = root.htmPreact.html, K = root.DawnUIFlow;
  return html`<div class="scr dealing" data-b="dealing"><div class="frame"><p role="status">Shuffling up the decks…</p>
    ${p.onBack ? html`<div class="foot"><${K.Thumb} onBack=${p.onBack}/></div>` : null}</div></div>`;
}

function Failed(p){
  const html = root.htmPreact.html;
  return html`<div class="stage fail" data-state="failed">
    <div class="failbox"><b>The table could not be dealt.</b><p>${p.why}</p><a class="classic" href="play.html">Try again</a></div>
  </div>`;
}

/* ---- what the URL asks for ---- */
const newSeed = () => String(Math.floor(Math.random() * 1e9));
function fromQuery(search, hash){
  const K = root.DawnUIFlow, q = new URLSearchParams(search || ""), cat = K.catalog;
  const last = K.readLast() || {}, has = k => !!cat.byKey(k);
  const hero = has(q.get("hero")) ? q.get("hero") : has(last.hero) ? last.hero : cat.list()[0].k;
  const foe = has(q.get("foe")) && q.get("foe") !== hero ? q.get("foe") : has(last.foe) && last.foe !== hero ? last.foe : cat.draw(hero);
  const urlFirst = q.get("first") === "1" ? 1 : q.get("first") === "0" ? 0 : null;
  const base = {screen: "f1", hero, foe, kind: "ai", seed: newSeed(), choice: null, urlFirst, mode: "hero", game: 0, v: q.get("v") || "phone",
    peek: q.get("peek") || null, ctx: null, fixedFoe: null, from: null, sheet: q.get("sheet") || null, query: null, menu: false, rules: false, session: null, pre: null, net: null, netErr: null, typical: null, roomCode: null, pace: q.get("pace"), join: String(q.get("join") || "").trim().toUpperCase() || null, key: hash ? root.DawnUIFriend.linkKey(hash) : null, guest: false};
  const sc = q.get("screen");
  if(/^f[1-4]$|^f9$|^c[1-8]$|^sel$|^who$|^about$|^house$/.test(sc || "")) return {...base, screen: sc, ...(sc === "sel" ? {selStep: q.get("step") || "hero"} : {})};
  /* A GAME SENT AS A LINK (v9.41, ui/send.js) */
  const gift = root.DawnUIFriend.gameOf(hash);
  if(gift) return {...base, screen: "shared", shared: {code: gift}};
  /* A FRIEND'S LINK (v9.23): the friend reaches the table at once and reads its rules (B6a), then picks a hero and sits down; a first visit too (nothing
     else is asked, the code is never lost) */
  if(/^[A-Z0-9]{4}$/.test(base.join || "")) return {...base, screen: "f9", kind: "phones", guest: true, roomCode: base.join};
  if(q.has("hero") || q.has("foe") || q.has("seed") || sc === "table")
    return {...base, screen: "table", query: Object.fromEntries(q.entries()), game: 1};
  return base;
}

/* the Peer a drive may install first (two phones in one page, offline); the real one loads from the CDN */
const peerSeam = () => root.__dawnPeer ? {Peer: root.__dawnPeer} : {};
const MANUAL = {throw: true, seat: true, sit: true};   /* `sit`: a friends' table asks its guest (B6a) */

/* the hunt for an opponent at the server table (flow.js findOpponent over the session's networked door) */
let finder = null;
function stopFinder(){ if(finder){ try { finder.cancel(); } catch(e){} finder = null; } }
/* THE SERVER'S DOOR, once: the same transport and sign-in the classic page's srvWire / srvWho are (a drive's __dawnServerTransport wins) */
const serverDoor = () => { const ST = root.DawnServerTable; return {transport: ST.defaultTransport(root.SERVER_TABLE, root), identity: ST.defaultIdentity(root.SERVER_TABLE, root.DawnUISession.pageStore(root), root)}; };
/* the seat this phone may claim back at a server table, and what each refusal says: ui/friend.js */
const savedSeat = r => root.DawnUIFriend.savedSeat(r || root), rejoinWords = (why, code) => root.DawnUIFriend.rejoinWords(why, code);
let rejoinGen = 0;
/* a restored backup's settings, worn at once: what the page read when it opened and holds since (the rest is read where it is used) */
function wear(){
  const A = root.DawnUIAudio, get = k => root.DawnUIFlow.store(k), v = parseFloat(get("dawnui.audio.volume"));
  if(A){ A.setMuted(get("dawnui.audio.muted") === "1"); if(isFinite(v)) A.setVolume(v); }
  if(director) director.speed(get(root.DawnUIFlow.K_SPEED) || "standard");
  if(root.DawnUITune) root.DawnUITune.apply(director);
}
/* the last FRIENDLY | RANKED choice, per device */
const RANKED_KEY = "crescendo.ranked";
const readRanked = () => { try { return root.DawnUISession.pageStore(root).get(RANKED_KEY, false) === true; } catch(e){ return false; } };
const saveRanked = v => { try { root.DawnUISession.pageStore(root).set(RANKED_KEY, !!v); } catch(e){} };
/* M13 S5c: a LEAN ranked game (the phones play peer to peer; the server keeps the commitments and the records) — THE DEFAULT since v7.92, when the
   queue began pairing by kind (014_seek_lean.sql); ?lean=0 asks a refereed ranked game (the server plays every action) */
const leanRanked = () => { try { return !/[?&]lean=0(&|$)/.test(String(root.location && root.location.search || "")); } catch(e){ return true; } };
function startFinder(hero, ranked, hooks){
  const ST = root.DawnServerTable, S = root.DawnUISession, door = serverDoor(), lean = !!ranked && leanRanked();
  finder = root.DawnUIFlow.findOpponent({
    /* engine/servertable.js's seek, as the classic page's seekAsk asks it: `ranked` rides on every ask (and the table it opened is ranked) */
    seek: q => ST.seek(door, {...q, ranked, ...(lean ? {lean: true} : {})}),
    /* the table the queue names: a match sits as a joiner; the one this seek opened is sat at as its creator (the classic's role: "creator") */
    open: (table, matched) => S.openNetworked({how: lean ? "lean-join" : "server-join", code: table, hero, manual: MANUAL, ...door, ...(lean ? peerSeam() : {}), keep: S.pageStore(root), ...(matched ? {} : {role: "creator"}), ...(lean ? {line: () => root.DawnUIFriend.pipe(root)} : {}), tune: {pollMs: 20000, fallbackMs: 2000}}, root).start(),
    setTimer: (f, ms) => setTimeout(f, ms), clearTimer: h => clearTimeout(h)
  }, hooks);
}

/* ---- BACK ON THE FLOW SCREENS (P16a) ----
   Off the title and off the table (the table keeps its own entries, above), the app holds ONE history entry; a back gesture that pops
   it presses the screen's own Back button (every flow screen draws one, `aria-label="Back"`), so the gesture steps back exactly as the
   button does and never leaves play.html from F2/F3/F4/the select/WHO. On the title the entry is let go (the next back leaves, as a
   page should). A pop that lands ON our own entry is the table unwinding its own above it (it may exit onto a flow screen), not a back past ours:
   it is ignored.
   `f` is {held, skip, screen}; `screen()` names the screen now. Pure of React: a drive and a node drill may call it with a fake `root`. */
function holdFlow(r, f){
  const H = r.history;
  if(!H || !H.pushState) return { sync: () => {}, off: () => {} };
  const flow = sc => sc !== "table" && sc !== "f1";
  const tok = String(Math.random()).slice(2), ours = st => !!(st && st.dawn === "flow" && st.id === tok);   /* this page's own entry, not a stale one a reload left */
  const sync = () => {
    const sc = f.screen();
    if(flow(sc) && !f.held){ try { H.pushState({dawn: "flow", id: tok}, ""); f.held = true; } catch(e){} }
    else if(sc === "f1" && f.held){ f.held = false; f.skip++; try { H.back(); } catch(e){ f.skip--; } }
  };
  const pop = e => {
    if(f.skip > 0){ f.skip--; return; }
    const sc = f.screen();
    if(sc === "table" || ours(H.state)) return;
    if(!f.held) return;
    f.held = false;
    const d = r.document, b = d && (d.querySelector('.scr [data-b="sums-close"]') || d.querySelector('.scr [aria-label="Back"]'));
    if(b && !b.disabled) b.click();
    r.setTimeout(sync, 0);                      /* still on a flow screen (or one with no Back): hold again */
  };
  /* ESCAPE (J234) presses what is in sight, the nearest first: a card being read, a sheet's scrim, then the screen's Back. A sheet with an Escape of its
     own (the menu, the rules, Look back) has answered by the time this looks; in a text box the first press only leaves the box */
  const esc = e => { if(e.key !== "Escape" || e.repeat) return; const d = r.document, on = d.activeElement;
    if(on && /^(INPUT|TEXTAREA)$/.test(on.tagName)) return on.blur();
    r.setTimeout(() => { if(e.defaultPrevented || f.screen() === "table") return;
      const b = d.querySelector('.scr [data-b="reader"]') || d.querySelector('.scr [data-b="scrim"]') || [...d.querySelectorAll('.scr [aria-label="Back"]')].pop();
      if(b && !b.disabled) b.click(); }, 0); };
  r.addEventListener("popstate", pop); r.addEventListener("keydown", esc);
  return { sync, off: () => { r.removeEventListener("popstate", pop); r.removeEventListener("keydown", esc); } };
}

function App(){
  const P = root.htmPreact, html = P.html, useState = P.useState, useEffect = P.useEffect;
  const K = root.DawnUIFlow, cat = K.catalog, D = dir(), S = root.DawnUISession, FR = root.DawnUIFriend;
  const st = useState(() => { const q = fromQuery(root.location && root.location.search, root.location && root.location.hash), o = q.screen === "table" || q.shared ? null : FR.straight(root, q.join);   /* this tab was at a friend's table: straight back to it */
    return {...q, ranked: readRanked(), who: whoNow(), ...(o ? {screen: "f9", kind: "rejoin", v: "rejoin", hero: o.hero, straight: o, rj: {code: o.code, friend: o}} : {})}; }), s = st[0], setS = st[1];
  const tk = useState(0), bump = () => tk[1](n => n + 1);
  const nav = patch => setS(x => ({...x, ...patch}));
  /* late: the engine is not here yet. `later(f)` runs f now, or the moment it is; Back on the waiting screen drops it */
  const lt = useState(!arrived), late = lt[0], setLate = lt[1];
  useEffect(() => { if(!late) return; const here = () => setLate(false); if(arrived) here(); else onArrive.push(here); }, []);
  const later = f => late ? nav({hold: f}) : f();
  useEffect(() => { if(!late && s.hold){ const f = s.hold; nav({hold: null}); f(); } }, [late, s.hold]);
  /* a plain move clears what the daily and a campaign match fixed; the Circuit's own screens remember where they were opened from */
  /* THE FIELD remembers its own door (M8 small item): entered from the select or the Circuit, its Back returns there even after a
     game sat from it (F4's Back then arrives from "f4") */
  const go = (screen, patch) => nav({screen, from: s.screen === "table" ? "f1" : s.screen, ...(/^(f3|f4)$/.test(screen) ? {} : {ctx: null, fixedFoe: null}), multi: false,
    ...(screen === "c7" ? {fieldFrom: /^(sel|c6)$/.test(s.screen) ? s.screen : s.fieldFrom || null} : {}), ...(patch || {})});
  const modes = S.modes(root);
  const dropPre = () => { if(s.pre){ try { s.pre.dispose(); } catch(e){} } };
  const dropNet = () => { stopFinder(); if(s.net){ try { s.net.dispose(); } catch(e){} } };
  /* F4: a fresh seed, a fresh coin */
  /* P15: a Tutorial's first game seats you first (no roll to call): your first move comes at once, not after the mirror's whole turn;
     its rematch rolls as any local table does (CEO default, the user may overrule) */
  /* J141 (+J118 2): a hero seated by ANY door (the F3 grid, Single Player's Fight, a campaign pick) is the Title's hero too: Back from the sit-down used to leave "YOUR HERO" on the old one and the Tutorial seated it */
  const rememberHero = k => { try { if(k && cat.byKey(k)){ const SS = root.DawnUISession; SS.writeLast({...(SS.readLast() || {}), hero: k}); } } catch(e){} };
  const sit = patch => { rememberHero(patch && patch.hero); return nav({screen: "f4", mode: "hero", seed: newSeed(), choice: null, pre: null, net: null, netErr: null, urlFirst: patch && patch.ctx && patch.ctx.kind === "tutorial" ? 0 : null, ...(patch || {})}); };
  /* THE OPENING (Alpha M7b): a raw first visit passes WHO once (name + player id) on its way to Single or Multiplayer */
  const gate = (screen, patch) => s.who && !s.who.welcomed ? go("who", {after: {screen, patch: patch || null}}) : go(screen, patch);
  const Sel = root.DawnUISelect, Id = root.DawnUIIdentity;
  /* J80 (CEO default, user may overrule): a first Single player goes straight to the heroes; WHO waits for Multiplayer and the title chip */
  const single = step => go("sel", {selStep: step || "hero"});
  /* THE CAMPAIGN MATCH: the player chose both heroes and the order (no coin, ALPHA §4) */
  const fight = pk => sit({hero: pk.me, foe: pk.foe, kind: "ai", urlFirst: pk.first ? 0 : 1, ctx: {kind: "camp", first: !!pk.first, from: pk.from === "c7" || pk.from === "c6" ? pk.from : null}, selFirst: !!pk.first, peek: null, fixedFoe: null});
  const fail = why => nav({screen: "fail", why});
  /* the hero the title shows (the last one played, else the first): the TUTORIAL seats it against its own mirror in one tap, F4 can still change it */
  /* T3: a tutorial rides a ctx to the table, as the campaign and the daily do (docs/TUTORIAL.md §1); local only, never on the wire */
  const tutCtx = k => ({kind: "tutorial", hero: k, tips: root.DawnUITips ? root.DawnUITips.tipsOn() : true});
  const tutorial = () => later(() => sit({hero: titleHero(), foe: titleHero(), kind: "tutorial", peek: null, fixedFoe: null, rules: false, ctx: tutCtx(titleHero())}));
  const titleHero = () => { const h = (K.readLast() || {}).hero; return h && cat.byKey(h) ? h : cat.list()[0].k; };
  /* THE CIRCUIT's doors (ui/circuit-play.js, circuit-view.js): every one starts a real game through the same F3 / F4 / session path */
  const CCx = root.DawnCircuit, heroKeys = () => K.catalog.list().map(h => h.k);
  const circ = {
    go: id => go(id), back: () => go(s.from && /^(c\d|f\d)$/.test(s.from) && s.from !== "c4" ? s.from : "c6"),
    toTitle: () => go("f1"), toWays: () => go("f2"), toCircuit: () => go("c6"),
    findOpponent: () => go("f3", {mode: "hero", kind: "online"}),
    sitAs: (hero, foe) => sit({hero, foe: foe || cat.draw(hero), kind: "ai", ctx: null, fixedFoe: null, peek: null}),
    /* a kept game (ui/shelf.js): its page, whose way back is this list with that game open */
    lookBack: g => root.DawnUILazy.load("review", root).then(() => nav({screen: "look", game: s.game + 1, look: {shelf: g.id, foe: K.firstName((cat.byKey(g.foe) || {}).n), steady: g.level === "steady"}}), () => fail("Look back did not arrive. Check your connection, then try again.")),
    replay: g => {
      const dailyNow = g.kind === "daily" && g.day === CCx.dayOf();
      sit({hero: g.me, foe: g.foe, seed: g.seed, urlFirst: g.first ? 0 : 1, kind: "ai", peek: null, fixedFoe: null,
        ctx: dailyNow ? {kind: "daily", day: g.day, seed: g.seed, first: g.first ? 0 : 1} : null});
    },
    daily: () => {
      const d = CCx.dailyDeal(CCx.dayOf(), cat.list());
      sit({hero: d.me, foe: d.foe, seed: d.seed, urlFirst: d.first, kind: "ai", peek: null, fixedFoe: null, ctx: {kind: "daily", day: d.day, seed: d.seed, first: d.first}});
    },
    fight: pk => fight({...pk, from: s.screen}), toSel: () => go("sel")
  };

  /* a networked surface in play: re-render on its phases and awaits, and every beat while it waits (the lobby has no event for "the friend arrived") */
  useEffect(() => {
    if(!s.net) return;
    const offs = [s.net.onPhase(bump), s.net.onAwait(bump)];
    const t = setInterval(bump, 400);
    return () => { offs.forEach(f => f()); clearInterval(t); };
  }, [s.net]);
  /* BACK on the flow screens (holdFlow above): one listener for the app's life, re-synced on every screen */
  const flowH = P.useRef(null);
  if(!flowH.current) flowH.current = {held: false, skip: 0, screen: () => "f1", h: null};
  flowH.current.screen = () => s.screen === "shared" && !(s.shared && s.shared.sheet) ? "f1" : s.screen;   /* a guest's first page is a front door: back leaves it */
  useEffect(() => { const f = flowH.current; f.h = holdFlow(root, f); return () => f.h.off(); }, []);
  /* "All card art" (Menu > Fine-tune, off by default): a few seconds in, when the first screen has drawn */
  useEffect(() => { const T = root.DawnUITune, t = T && T.get("allArt") ? root.setTimeout(T.stockArt, 3000) : 0; return () => root.clearTimeout(t); }, [late]);
  useEffect(() => { if(flowH.current.h) flowH.current.h.sync(); });
  useEffect(() => { if(s.shared && s.screen === "f1"){ K.spendLink(root); nav({shared: null}); } }, [s.screen]);
  useEffect(() => { if(!late && s.straight){ nav({straight: null}); backTo(s.straight); } else if(!late && s.screen === "f9" && s.join && !s.net && !s.netErr){ nav({join: null}); openRoom(s.hero, "room-guest", s.join); } }, [late]);
  const stage = s.net || s.netErr ? K.netStage(s.net, s.netErr) : null;
  /* a reclaimed seat is "playing" before the table's snapshot lands: the TABLE needs the game itself (state), so it waits for it */
  const dealt = !!(s.net && s.net.state && s.net.state());
  useEffect(() => {
    if(s.screen === "f9" && s.kind === "rejoin"){
      /* a kept game stands on this phone before the other one is found: the table says who is away */
      if((stage === "play" || (stage === "drop" && s.rj && s.rj.friend)) && dealt) nav({screen: "table", session: s.net, game: s.game + 1});
      if(stage === "end" && s.net) s.net.forget();   /* it finished while this phone was away: nothing to come back to */
      return;
    }
    if(s.guest && (stage === "sit" || stage === "play")) K.spendLink(root);
    /* the hero this phone sits down as is the table's to say: a rule may deal it (B6a) */
    if(s.screen === "f9" && (stage === "sit" || stage === "play")) nav({screen: "f4", mode: "hero", choosing: false, hero: s.net.pick && s.net.pick.hero || s.hero});
    if(s.screen === "f4" && s.net && stage === "wait") nav({screen: "f9"});   /* the friend went away before the deal: the table waits for the next one */
  }, [stage, s.screen, dealt]);

  /* A FRIEND'S LINE THAT WENT BEFORE THE DEAL (B6a): they were reading, or their phone slept. The same table is dialled again, three times, before it is said */
  const lost = !!(s.net && s.guest && s.kind === "phones" && /^f[49]$/.test(s.screen) && s.net.dropped && !(s.net.state && s.net.state()) && !(s.net.fault && s.net.fault())), redialled = P.useRef(0);
  useEffect(() => { if(!lost || redialled.current >= 3) return; const t = root.setTimeout(() => { redialled.current++; dropNet(); openRoom(s.hero, "room-guest", s.roomCode); }, 800); return () => root.clearTimeout(t); }, [lost]);
  /* a friends' table, or the one this phone kept (ui/friend.js); Back while it loads lets it go */
  const roomKit = () => { const gen = ++rejoinGen; return {nav, bump, key: s.key, rules: s.house, peer: peerSeam(), door: serverDoor, manual: MANUAL, still: () => gen === rejoinGen}; };
  const openRoom = (hero, how, code0, rules) => FR.table({...roomKit(), ...(rules ? {rules} : {})}, hero, how, code0);
  const backTo = o => FR.table(roomKit(), o.hero, o.seat === 0 ? "room-host" : "room-guest", o.code, o);
  const openServer = (hero, ranked) => {
    nav({screen: "f9", kind: "online", v: "server", net: null, netErr: null, hero, typical: null, nameAsk: null});
    try {
      startFinder(hero, !!ranked, {onSurface: (net, info) => nav({net, typical: info.typical}),
        /* the queue says this player has no name (a ranked table needs one): back to the hero step with the name sheet, not a dead end */
        onFail: e => { if(e && e.why === "ranked-name"){ stopFinder(); nav({screen: "f3", mode: "hero", kind: "online", netErr: null, nameAsk: hero}); } else nav({netErr: e || new Error("the server could not be reached")}); }});
    }
    catch(e){ nav({netErr: e}); }
  };
  /* FRIENDLY | RANKED chosen at F3: a ranked seek needs a player name first (the classic's "ranked-name"); the referee knows it, `whoAmI` asks */
  const startOnline = hero => {
    if(!s.ranked) return openServer(hero, false);
    const ST = root.DawnServerTable;
    ST.whoAmI(serverDoor()).then(w => w && w.name ? openServer(hero, true) : nav({nameAsk: hero}), () => openServer(hero, true));
  };
  /* BACK TO YOUR TABLE: claim the saved seat; F9 "rejoin" waits for the table's answer, then the replayed game is the TABLE */
  const rejoin = r => {
    const gen = ++rejoinGen, hero = (K.readLast() || {}).hero, h0 = hero && cat.byKey(hero) ? hero : cat.list()[0].k;
    nav({screen: "f9", kind: "rejoin", v: "rejoin", net: null, netErr: null, hero: h0, rj: {code: r.code, role: r.role}});
    try {
      const net = S.openNetworked({how: "server-reclaim", code: r.code, hero: h0, manual: MANUAL, ...serverDoor(), keep: S.pageStore(root), role: r.role, tune: {pollMs: 20000, fallbackMs: 2000}}, root);
      net.start().then(() => { if(gen !== rejoinGen){ try { net.dispose(); } catch(e){} return; } nav({net}); },
        e => { if(gen === rejoinGen) nav({netErr: e || new Error("the table could not be reached")}); });
    } catch(e){ nav({netErr: e}); }
  };
  const saveName = name => root.DawnServerTable.setName(serverDoor(), name).then(() => openServer(s.nameAsk, true));
  const chooseRanked = v => { saveRanked(v); nav({ranked: v}); };
  /* a hero picked in F3: the next step depends on what was chosen at F2 */
  const picked = k => {
    if(s.mode === "foe") return sit({foe: k, kind: "ai", peek: null, ...(s.ctx && s.ctx.kind === "tutorial" ? {ctx: null} : {})});   /* a foe that is not the mirror is no tutorial */
    if(s.fixedFoe) return sit({hero: k, foe: s.fixedFoe, kind: "ai", peek: null});
    if(s.kind === "phones"){ nav({hero: k}); return openRoom(k, "room-host"); }
    if(s.kind === "online") return startOnline(k);
    /* the Tutorial (T1): the hero against its own mirror; any other way draws a foe that is not you */
    const tut = s.kind === "tutorial" || (s.ctx && s.ctx.kind === "tutorial");
    sit({hero: k, foe: tut ? k : s.foe === k || !cat.byKey(s.foe) ? cat.draw(k) : s.foe, peek: null, ...(tut ? {ctx: tutCtx(k)} : {})});
  };

  /* a table (or the replay of one) hands over to the next screen: nothing of it stays behind */
  const leave = to => nav({session: null, query: null, menu: false, net: null, ctx: null, fixedFoe: null, again: null, ended: null, replay: null, game: s.game + 1, ...to});

  /* a page whose files come when it is asked for (ui/lazy.js) */
  const byDemand = (group, here, draw) => { if(here) return draw();
    if(!s.lateBad) root.DawnUILazy.load(group, root).then(bump, () => nav({lateBad: true}));
    return s.lateBad ? html`<div class="scr"><div class="frame"><div class="failbox"><b>This page did not arrive.</b><p>Check your connection, then try again.</p><button class="btn" data-tap data-b=${group + "-retry"} onClick=${() => nav({lateBad: false})}>Try again</button><button class="btn sec" data-tap data-b="back" aria-label="Back" onClick=${() => go("f1", {lateBad: false})}>Back to the title</button></div></div></div>` : html`<${Dealing} onBack=${() => go("f1")}/>`; };
  let body;
  const waits = late && (s.hold || s.menu || s.rules || !EARLY.test(s.screen));
  if(waits) body = html`<${Dealing} onBack=${s.screen === "table" ? null : () => s.hold || s.menu || s.rules ? nav({hold: null, menu: false, rules: false}) : go("f1")}/>`;
  else if(!late && !whole() && !EARLY.test(s.screen)) body = html`<${Failed} why="Part of the game did not arrive. Check your connection, then try again."/>`;
  else switch(s.screen){
    case "table": body = html`<${root.DawnUITableScreen.TableScreen} key=${s.game} query=${s.query} session=${s.session}
      ctx=${s.ctx} again=${s.again} ended=${s.ended} pace=${s.pace} onExit=${leave}/>`; break;
    case "replay": body = html`<${root.DawnUIReplay.Screen} key=${s.game} ...${s.replay} pace=${s.pace} director=${D} onExit=${leave}/>`; break;
    case "look": body = html`<${root.DawnUIShelf.Page} key=${s.game} look=${s.look} pace=${s.pace} onExit=${leave} onClose=${() => go("c3", {detail: s.look.shelf, look: null})}/>`; break;
    case "fail": body = html`<div class="scr"><div class="frame"><div class="failbox"><b>The table could not be dealt.</b><p>${s.why}</p><button class="btn" data-tap data-b="back" onClick=${() => go("f1")}>Back to the title</button></div></div></div>`; break;
    case "c1": case "c2": case "c3": case "c4": case "c6": case "c7": case "c8": {
      const CV = root.DawnUICircuitView, CP = root.DawnUICircuitPlay, C = {c1: CV.C1, c2: CV.C2, c3: CV.C3, c4: CV.C4, c6: CP.C6, c7: CP.C7, c8: CP.C8}[s.screen];
      body = html`<${C} key=${s.screen} nav=${circ} from=${s.screen === "c7" ? s.fieldFrom || s.from : s.from} sheet=${s.sheet} detail=${s.detail} tab=${s.v === "latest" ? "latest" : null}/>`; break;
    }
    case "shared": body = byDemand("review", root.DawnUISend, () => html`<${root.DawnUISend.Page} key=${s.game} look=${s.shared} pace=${s.pace} onLook=${x => nav({shared: x})} onExit=${leave} onPlay=${() => go("f1")}/>`); break;
    case "about": { const A = root.DawnUIAbout;
      body = byDemand("about", A, () => html`<${A.About} onBack=${() => go("f1")} onTutorial=${tutorial} onPlay=${() => single("hero")} onAsk=${() => nav({menu: "ask"})} onRules=${() => nav({rules: true})}/>`); break; }
    case "who": body = html`<${Sel.Who} rec=${s.who} first=${!s.who.welcomed} onSave=${n => nav({who: Id.setName(null, n)})}
        onContinue=${() => { const w = Id.welcome(null), a = s.after; nav({who: w, after: null}); if(a) go(a.screen, a.patch || undefined); else go("f1"); }}
        onBack=${() => go("f1", {after: null})} onExport=${() => Sel.backup(s.who)}
        onImport=${r => { const w = root.DawnUIBackup.restore(null, r, root.DawnCircuit); if(root.DawnUICircuitView) root.DawnUICircuitView.reload(); wear(); nav({who: w, ranked: readRanked()}); return w; }}/>`; break;
    case "sel": body = html`<${Sel.Select} key=${"sel" + (s.selStep || "")} hero=${s.hero} foe=${s.foe} step=${s.selStep} first=${s.selFirst !== false}
        onBack=${() => go("f1")} onFight=${fight} onField=${() => go("c7")}/>`; break;
    case "f2": body = html`<${K.Ways} multi=${!!s.multi} modes=${modes} onCircuit=${() => go("c6")} onBack=${() => go("f1")} onRules=${() => nav({rules: true})}
        onTutorial=${() => go("f3", {mode: "hero", kind: "tutorial"})} onAI=${() => go("f3", {mode: "hero", kind: "ai"})}
        onPhones=${() => go("house", {kind: "phones"})} onServer=${() => go("f3", {mode: "hero", kind: "online"})}/>`; break;
    /* A FRIENDS' TABLE AND ITS RULES (B6a, ui/house.js) */
    case "house": { const HU = root.DawnUIHouse;
      body = byDemand("net", HU, () => html`<${HU.Create} rules=${s.house} page=${s.v} onBack=${() => go("f2", {multi: true})}
        onOpen=${r => { if(r.heroes !== "random") return go("f3", {mode: "hero", kind: "phones", house: r, peek: null}); nav({house: r}); openRoom(s.hero, "room-host", null, r); }}/>`); break; }
    case "f3": body = html`<${K.Heroes} key=${s.mode + (s.peek || "") + (s.fixedFoe || "")} fixedFoe=${s.fixedFoe} mode=${s.mode} current=${s.mode === "foe" ? s.foe : s.hero} peek=${s.peek}
        online=${s.kind === "online" && s.mode !== "foe" && !s.fixedFoe} ranked=${!!s.ranked} onRanked=${chooseRanked}
        ban=${s.kind === "phones" && s.house ? s.house.ban : null}
        onBack=${() => s.kind === "phones" && s.mode !== "foe" ? go("house") : go(s.mode === "foe" || s.fixedFoe ? (s.mode === "foe" ? "f4" : "f2") : "f2")} onPick=${picked}/>`; break;
    case "f4": {
      let seating, shuffle, choose = () => {}, foeKey = s.foe;
      /* both heroes are known here, seconds before the deal: their art starts now (ui/art.js; asked once, a repeat costs a lookup) */
      if(!s.net && s.hero && s.foe && warmed !== s.hero + "|" + s.foe){ warmed = s.hero + "|" + s.foe; S.warmMatch(root, s.hero, s.foe); }
      if(s.net){
        const lob = s.net.lobby && s.net.lobby(), fk = lob && lob.heroes && lob.heroes[1 - s.net.seat];
        foeKey = fk && cat.byKey(fk) ? fk : cat.list()[0].k;
        seating = K.seatingNet(s.net, K.firstName((cat.byKey(foeKey) || {}).n));
        choose = id => { const why = s.net.awaiting() === "throw" ? s.net.throwNow(id) : s.net.callSeating(id); if(!why) bump(); };
        shuffle = () => nav({screen: "table", session: s.net, game: s.game + 1});
      } else if(s.pre){
        seating = s.ctx && s.ctx.kind === "camp" && Sel ? Sel.campSeating(s.ctx.first, K.firstName((cat.byKey(s.foe) || {}).n)) : K.seatingLocal(s.pre.seating || {winner: 0, first: 0, needsChoice: false}, K.firstName((cat.byKey(s.foe) || {}).n));
        shuffle = () => nav({screen: "table", session: s.pre, pre: null, game: s.game + 1});
      } else {
        const dcall = s.ctx && s.ctx.kind === "daily" && root.DawnUICircuitPlay ? root.DawnUICircuitPlay.dailySeating(s.urlFirst, K.firstName((cat.byKey(s.foe) || {}).n))
          : s.ctx && s.ctx.kind === "camp" && Sel ? Sel.campSeating(s.ctx.first, K.firstName((cat.byKey(s.foe) || {}).n)) : null;
        const call = s.urlFirst != null ? {winner: s.urlFirst === 0 ? 0 : 1, first: s.urlFirst, needsChoice: false} : S.coinCall(s.seed, root, s.choice);
        seating = dcall || K.seatingLocal(call, K.firstName((cat.byKey(s.foe) || {}).n), s.choice);
        choose = id => nav({choice: id});
        shuffle = () => {
          try {
            /* the Daily deals everyone the same seed and seats; since M8 (J8's ruling) the player wears their own sideboard there too */
            const sess = S.openLocal({query: {hero: s.hero, foe: s.foe, seed: s.seed, ...(s.pace != null ? {pace: s.pace} : {})}, first: call.first}, root);
            nav({screen: "table", session: sess, game: s.game + 1});
          } catch(e){ fail(String(e && e.message || e)); }
        };
      }
      body = html`<${K.SitDown} ctx=${s.ctx} rules=${s.net && s.net.rules ? s.net.rules() : null} chair=${s.net ? s.net.seat : 0} key=${s.hero + foeKey + (s.seed || "") + (seating.text || "") + (seating.choices ? "c" : "")} hero=${s.hero} foe=${foeKey} seating=${seating} net=${!!s.net} director=${D}
        onBack=${() => { dropPre(); dropNet(); go(s.ctx ? (s.ctx.kind === "daily" ? "c8" : s.ctx.kind === "camp" ? s.ctx.from || "sel" : "f1") : "f1", {pre: null, net: null}); }}
        onHero=${() => s.ctx && s.ctx.kind === "camp" ? go("sel", {selStep: "hero"}) : go("f3", {mode: "hero"})} onFoe=${() => s.ctx && s.ctx.kind === "camp" ? go("sel", {selStep: "foe"}) : go("f3", {mode: "foe"})}
        note=${s.net || foeKey == null ? "" : S.guideNote(root, s.hero, foeKey)} onChoose=${choose} onShuffle=${shuffle} onDeck=${() => nav({screen: "lo"})}/>`;
      break;
    }
    /* THE SIDEBOARD (v7.32, J7; ui/loadout.js): the equipment and the cuts, saved per hero where every deal reads them. A game this
       sit-down already dealt (a rematch) is dealt again with the new board, the same seed and seating. */
    case "lo": {
      const LO = root.DawnUILoadout, foeK = s.foe || null, mine = !!foeK && !s.net;
      /* who goes first at this sit-down (0 = you): the dealt game's, the campaign's chosen order, the URL's, else the coin's call */
      const first = s.pre && s.pre.pick ? s.pre.pick.first : s.ctx && s.ctx.kind === "camp" ? (s.ctx.first ? 0 : 1)
        : s.urlFirst === 0 || s.urlFirst === 1 ? s.urlFirst : (() => { try { return S.coinCall(s.seed, root, s.choice).first; } catch(e){ return null; } })();
      const st = S.pageStore(root);
      const done = out => {
        /* M8: a matchup's boards go under its own keys (only the orders the player touched); a networked table keeps the hero's board */
        if(mine){ Object.keys(out.boards || {}).forEach(t => st.set(S.MATCH_KEY(s.hero, foeK, +t), out.boards[t])); S.setGuide(root, s.hero, foeK, out.note); }
        else if(out.board) st.set(S.LOADOUT_KEY(s.hero), out.board);
        if(s.pre && s.pre.pick){
          const old = s.pre, pk = old.pick;
          try { const n = S.openLocal({query: {hero: pk.hero, foe: pk.foe, seed: pk.seed, ...(s.pace != null ? {pace: s.pace} : {})}, first: pk.first}, root);
            n.seating = old.seating; old.dispose(); return nav({screen: "f4", pre: n}); } catch(e){}
        }
        nav({screen: "f4"});
      };
      const own = t => { const b = st.get(S.MATCH_KEY(s.hero, foeK, t), null); return b && Array.isArray(b.gearIdx) ? b : S.savedBoard(root, s.hero); };
      body = LO ? html`<${LO.Loadout} key=${s.hero + (foeK || "")} hero=${s.hero} foe=${mine ? foeK : null} first=${first} boards=${mine ? [own(0), own(1)] : null}
        board=${mine ? null : S.savedBoard(root, s.hero)} note=${mine ? S.guideNote(root, s.hero, foeK) : ""} onBack=${() => nav({screen: "f4"})} onDone=${done}/>`
        : html`<div class="scr"></div>`;
      break;
    }
    case "f9": if(s.kind === "rejoin"){
      const code = (s.rj && s.rj.code) || "", W = {title: "Back to your table", text: "Reaching table " + code + "…"};
      let w = W, again = null;
      if(s.netErr && s.rj && s.rj.friend){ w = FR.refused(s.netErr.why, code, !!s.rj.friend.srv); if(w.again) again = () => backTo(s.rj.friend); }
      else if(s.netErr){ w = rejoinWords(s.netErr.why, code); if(w.again) again = () => rejoin({code, role: s.rj && s.rj.role}); }
      else if(stage === "end") w = {title: "That game is over", text: "Table " + code + " finished while you were away. Nothing is waiting for you there.", dim: true};
      else if(stage === "fail" || stage === "drop") w = {title: "The table closed", text: "Table " + code + " closed before the game came back.", dim: true};
      else if(s.net) w = {title: "Seated at table " + code, text: "Waiting for the table to give your game back. If it never starts, go back to the title."};
      body = html`<${K.Waiting} v="rejoin" title=${w.title} text=${w.text} dim=${!!w.dim} onAgain=${again}
        onBack=${() => { rejoinGen++; dropNet(); go("f1", {net: null, netErr: null, rj: null, kind: "ai"}); }} onLeave=${() => { rejoinGen++; dropNet(); go("f1", {net: null, netErr: null, rj: null, kind: "ai"}); }}/>`;
      break;
    } else {
      /* THE FRIEND'S SIDE (B6a): the table's rules first, then a hero, then down */
      const HU = root.DawnUIHouse, asks = s.guest && s.kind === "phones" && s.net && !lost && s.net.awaiting && s.net.awaiting() === "sit", tr = s.net && s.net.rules ? s.net.rules() : null;
      const away = () => { dropNet(); K.spendLink(root); go("f1", {join: null, guest: false, choosing: false, net: null, netErr: null, kind: "ai"}); };
      if(asks && HU && tr){
        const hk = s.net.lobby().heroes[0], down = k => { const why = s.net.sitDown(k); if(!why) nav({choosing: false, hero: s.net.pick.hero}); };
        body = s.choosing && tr.heroes === "own" ? html`<${K.Heroes} key="invited" mode="hero" current=${s.hero} join=${String(s.roomCode || "")} ban=${tr.ban} onBack=${() => nav({choosing: false})} onPick=${down}/>`
          : html`<${HU.Invite} rules=${tr} code=${String(s.roomCode || "")} foe=${hk ? K.firstName((cat.byKey(hk) || {}).n) : null} wait=${tr.heroes === "same" && !hk} onBack=${away} onSit=${() => tr.heroes === "own" ? nav({choosing: true}) : down(null)}/>`;
        break;
      }
      const here = !!(s.net && s.net.here && s.net.here()), blind = s.kind === "phones" && (s.guest ? !(s.net && s.net.lobby && s.net.lobby() && s.net.lobby().heroes[1]) : !!(tr && tr.heroes === "random"));
      const v = stage === "fail" || (lost && redialled.current >= 3) ? "fail" : s.kind === "online" || s.v === "server" ? "server" : s.v === "quiet" || s.v === "fail" ? s.v : "phone";
      const code = s.roomCode ? String(s.roomCode).toUpperCase() : s.join ? String(s.join).toUpperCase() : "K7QM";
      /* a failure on the PHONE LINK, not the server: a friend room has no server, and a lean seat the server already gave a seat number failed reaching the other phone */
      const peer = s.kind === "phones" || (!!s.ranked && leanRanked() && !!s.net && s.net.seat != null);
      body = html`<${K.Waiting} v=${v} hero=${s.hero} code=${code} linkKey=${s.key} typical=${s.typical} ranked=${!!s.ranked} peer=${peer} guest=${!!s.guest && s.kind === "phones"} here=${here} blind=${blind} rules=${s.kind === "phones" ? tr : null} old=${peer && /different build/.test(String(s.net && s.net.fault && s.net.fault() || ""))}
        onBack=${() => { if(s.guest) return away(); dropNet(); go(s.kind === "phones" ? "house" : "f2", {net: null, netErr: null}); }}
        onAgain=${() => { if(s.kind === "online"){ dropNet(); openServer(s.hero, s.ranked); } else if(s.kind === "phones"){ dropNet(); redialled.current = 0; s.guest ? openRoom(s.hero, "room-guest", s.roomCode) : openRoom(s.hero, "room-host"); } else nav({v: "server", netErr: null}); }}
        onLeave=${() => { dropNet(); go("f1", {net: null}); }}
        onPlayAI=${() => { dropNet(); if(s.guest) K.spendLink(root); sit({foe: cat.draw(s.hero), kind: "ai", net: null, guest: false, join: null}); }}/>`;
      break;
    }
    default: { const mate = s.net ? null : FR.read(root), back = mate || (modes.server && !s.net ? savedSeat(root) : null);
      /* J57: a saved single-player game is offered back (a seat at a server table, the rarer and older promise, wins the slot) */
      const saved = back ? null : S.readSave(root);
      const resume = saved ? {hero: saved.rec.hero, foe: saved.rec.foe, go: () => later(() => {
        try { const sess = S.openLocal({query: s.pace != null ? {pace: s.pace} : {}, resume: saved.rec}, root);
          nav({screen: "table", session: sess, query: null, ctx: saved.ctx || null, hero: saved.rec.hero, foe: saved.rec.foe, game: s.game + 1}); }
        catch(e){ S.clearSave(root); fail("Your saved game could not be picked up again: " + String(e && e.message || e) + ". It has been cleared."); }
      })} : null;
      body = html`<${K.Title} back=${back} resume=${resume} onBack=${() => back && later(() => mate ? backTo(mate) : rejoin(back))} onCircuit=${() => go("c6")} onTrain=${tutorial} who=${s.who} onWho=${() => go("who")} onPlay=${() => single("hero")} onMulti=${() => gate("f2", {multi: true})} onHero=${() => single("hero")} onRules=${() => nav({rules: true})} onAbout=${() => go("about")}
        onGear=${() => nav({menu: true})} onFull=${() => nav({menu: "full"})}/>`; }
  }
  if(/^(table|replay)$/.test(s.screen) && !waits) return body;
  return html`<div class=${"stage fl" + (s.menu ? " mopen" : "")} data-screen=${s.screen}><${K.Sprite}/>${body}
    ${s.rules && !waits ? html`<${K.Rules} onTutorial=${tutorial} onClose=${() => nav({rules: false})}/>` : null}
    ${s.nameAsk ? html`<${K.NameAsk} initial=${s.who && s.who.name} onSave=${saveName} onCancel=${() => nav({nameAsk: null})}/>` : null}
    ${s.menu && !waits ? html`<${K.Menu} variant="title" view=${typeof s.menu === "string" ? s.menu : null} screen=${s.screen === "about" ? "about" : "title"} director=${D} onAbout=${() => go("about", {menu: false})} onTold=${told} onClose=${() => nav({menu: false})}/>` : null}</div>`;
}

/* someone told us what was unclear: the end of a game does not ask again (ui/result.js) */
const told = () => { if(root.DawnUIResult) root.DawnUIResult.told(root); };

/* this phone's player (ui/identity.js): made on the raw first visit; null where the module is missing (a drive's stripped page) */
function whoNow(){ try { return root.DawnUIIdentity ? root.DawnUIIdentity.ensure(null) : null; } catch(e){ return null; } }

function mount(el){
  const P = root.htmPreact, html = P.html;
  sound(); if(!arrived) onArrive.push(sound);   /* ui/audio.js comes behind the title (v9.17): nothing sounds before a tap, and it listens from the moment it is here */
  /* play.html's loading line (shown while the scripts arrive on a slow link) goes before the app takes the box */
  const wait = el && el.querySelector ? el.querySelector(".boot-wait") : null;
  if(wait && wait.parentNode) wait.parentNode.removeChild(wait);
  try { P.render(html`<${App}/>`, el); }
  catch(e){ P.render(html`<${Failed} why=${String(e && e.message || e)}/>`, el); }
  return TS() && TS().session();
}
/* the table's own screen (ui/tablescreen.js) arrives behind the title */
const TS = () => root.DawnUITableScreen || null;

return {mount, savedSeat, rejoinWords, session: () => TS() && TS().session(), pager: () => TS() && TS().pager(), director: dir, told, newSeed, Failed, fromQuery, holdFlow};
});
