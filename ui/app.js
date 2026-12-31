/* ============================================================
   ui/app.js — DawnUIApp: the screen router (README step 7). Title -> ways -> hero -> sit down -> TABLE -> result, and the
   menu, the pad and the thinking chip over the table.  boot.js calls `mount(el)` once the phone contract is set.

     F1 Title   SINGLE PLAYER opens the select, MULTIPLAYER the two doors (B6b: "doors", ui/flow.js; the Pub's list is "pub", ui/pub.js);
                the WHO chip opens WHO; a raw first visit passes WHO once on its way to either (`gate`); the gear opens the menu (sound, speed)
     WHO        ui/select.js `Who` (name, public id, backup) · SEL ui/select.js `Select` (every portrait, your order; FIGHT / RANDOM UNBEATEN -> F4
                with ctx {kind: "camp"}: "You chose", no coin; F4's Back and halves come back here)
     F2 Ways    F3 Heroes (the grid and the peek)   F4 Sit down (you below, them above, the coin)   F9 Waiting (?screen=f9&v=...)
     TABLE      DawnUITable.Live on a ui/session.js local session; over it: F8 menu (the hub's dots), F6 pad (the hub's pad button
                or a tap on the bout), F9 "thinking" chip, F7 result (the KO word, then the result pad)
     SHARED     a game sent as a link (#g=, ui/send.js `Page`): its guest watches it, plays it, or goes on to the title
     URL        ?hero=&foe=&seed=&first=&pace= opens the TABLE at once (drives, links); ?screen=f1|f2|f3|f4|f9|sel|who opens a screen (&step=foe for sel)
                (&v= for f9, &peek=<hero> for f3); nothing in the URL opens the title.
   WAITING NEVER STOPS PLAY (B6b, docs/MULTIPLAYER.md 4.1): a table that stands, or a search for an opponent, is moved into `s.park` when its player goes off to
     play the computer. Everything it says goes there (`into`), the title offers the way back to it, and when somebody comes the bell (ui/pub.js) lies over any screen.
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
   has run) and its `data-late` sheets with it (one still for paper is on its way). A page that is already parsed (a drive, a drill,
   no document) has everything. */
const EARLY = /^(f1|sel|who|fail)$/;
let arrived = !(root.document && root.document.readyState === "loading");
const onArrive = [];
if(!arrived) root.document.addEventListener("DOMContentLoaded", () => {
  const come = () => { arrived = true; onArrive.splice(0).forEach(f => f()); }, still = [...root.document.querySelectorAll('link[data-late][media="print"]')];
  let left = still.length; if(!left) return come();
  const one = () => { if(!--left) come(); };
  still.forEach(l => ["load", "error"].forEach(n => l.addEventListener(n, one, {once: true})));
});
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
/* the Pub's list is open to everybody (data/site.js `PUB`), or to this phone alone: ?pub=1 is remembered here. ?pub=0 forgets it and shows this visit the doors without the list */
const K_PUB = "dawnui.pub";
const pubOn = () => { const F = root.DawnUIFlow; return !/[?&]pub=0(&|$)/.test(root.location.search) && !!(root.PUB && (root.PUB.on || F.store(K_PUB) === "1")) && !!(root.SERVER_TABLE && root.SERVER_TABLE.on); };
const newSeed = () => String(Math.floor(Math.random() * 1e9));
function fromQuery(search, hash){
  const K = root.DawnUIFlow, q = new URLSearchParams(search || ""), cat = K.catalog;
  if(/^[01]$/.test(q.get("pub") || "")) K.store(K_PUB, q.get("pub"));
  const last = K.readLast() || {}, has = k => !!cat.byKey(k);
  const hero = has(q.get("hero")) ? q.get("hero") : has(last.hero) ? last.hero : cat.list()[0].k;
  const foe = has(q.get("foe")) && q.get("foe") !== hero ? q.get("foe") : has(last.foe) && last.foe !== hero ? last.foe : cat.draw(hero);
  const urlFirst = q.get("first") === "1" ? 1 : q.get("first") === "0" ? 0 : null;
  const base = {screen: "f1", hero, foe, kind: "ai", seed: newSeed(), choice: null, urlFirst, mode: "hero", game: 0, v: q.get("v") || "phone",
    peek: q.get("peek") || null, ctx: null, fixedFoe: null, from: null, sheet: q.get("sheet") || null, query: null, menu: false, rules: false, session: null, pre: null, net: null, netErr: null, typical: null, roomCode: null, park: null, pub: null, mate: null, seatAs: null, row: null, ask: null, any: false, ranked: false, pace: q.get("pace"), join: String(q.get("join") || "").trim().toUpperCase() || null, key: hash ? root.DawnUIFriend.linkKey(hash) : null, guest: false};
  const sc = q.get("screen");
  if(/^f[134]$|^f9$|^c[1-8]$|^sel$|^who$|^house$|^doors$|^pub$|^draft$/.test(sc || "")) return {...base, screen: sc, ...(sc === "sel" ? {selStep: q.get("step") || "hero"} : sc === "draft" && q.get("seed") ? {seed: q.get("seed")} : {})};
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
const MANUAL = {throw: true, seat: true, sit: true, draft: true, show: true};   /* `sit`: a friends' table asks its guest (B6a); `draft`: and both of them for their heroes (B7b) */

/* the hunt for an opponent (flow.js findOpponent). quit: the queue is being told to stop; the next ask waits for that (four seconds at most), or it is the new search that is stopped */
let finder = null, quit = null;
function stopFinder(){ if(finder){ let p; try { p = finder.cancel(); } catch(e){} quit = Promise.race([p, new Promise(r => setTimeout(r, 4000))]); finder = null; } }
/* THE SERVER'S DOOR, once: the same transport and sign-in the classic page's srvWire / srvWho are (a drive's __dawnServerTransport wins) */
const serverDoor = () => { const ST = root.DawnServerTable; return {transport: ST.defaultTransport(root.SERVER_TABLE, root), identity: ST.defaultIdentity(root.SERVER_TABLE, root.DawnUISession.pageStore(root), root)}; };
/* the seat this phone may claim back at a server table, and what each refusal says: ui/friend.js */
const savedSeat = r => root.DawnUIFriend.savedSeat(r || root), rejoinWords = (why, code) => root.DawnUIFriend.rejoinWords(why, code);
let rejoinGen = 0, rankGen = 0;
/* a restored backup's settings, worn at once: what the page read when it opened and holds since (the rest is read where it is used) */
function wear(){
  const A = root.DawnUIAudio, get = k => root.DawnUIFlow.store(k), v = parseFloat(get("dawnui.audio.volume"));
  if(A){ A.setMuted(get("dawnui.audio.muted") === "1"); if(isFinite(v)) A.setVolume(v); }
  if(director) director.speed(get(root.DawnUIFlow.K_SPEED) || "standard");
  if(root.DawnUITune) root.DawnUITune.apply(director);
}
/* WAITING NEVER STOPS PLAY: what moves aside with a table that stands (or a search), and what it may still say from there; the rest it says is about the page it left */
const PARKED = ["net", "netErr", "kind", "hero", "house", "welcome", "pass", "roomCode", "key", "typical", "ranked", "tries", "pub", "mate", "seat"], ASIDE = ["net", "netErr", "typical", "roomCode", "key", "pub"];
const only = (o, ks) => { const r = {}; ks.forEach(k => { if(k in o) r[k] = o[k]; }); return r; };
/* a screen the bell takes its player away from leaves nothing behind */
const CLEAR = {session: null, query: null, menu: false, rules: false, ctx: null, fixedFoe: null, again: null, ended: null, replay: null, look: null, pre: null, netErr: null, nameAsk: null, hold: null, peek: null, row: null, ask: null, word: "", wrong: false, choosing: false, asked: false};
const BELL_MS = 20000, COMES_MS = 30000, MORE = 3;   /* how long a found opponent waits for an answer; how long a guest who was told yes may take to arrive; how often a ranked search goes on by itself */
/* a LEAN ranked game (M13 S5c: the phones play peer to peer; the server keeps the commitments and the records) is the default; ?lean=0 asks a refereed one (docs/REFEREED.md) */
const leanRanked = () => { try { return !/[?&]lean=0(&|$)/.test(String(root.location && root.location.search || "")); } catch(e){ return true; } };
/* the two-phone files first: a networked table's surface is one of them (ui/nettable.js) */
const netReady = () => root.DawnUINetTable || !root.DawnUILazy ? Promise.resolve() : root.DawnUILazy.load("net", root);
function startFinder(hero, ranked, hooks){
  const ST = root.DawnServerTable, S = root.DawnUISession, door = serverDoor(), lean = !!ranked && leanRanked();
  finder = root.DawnUIFlow.findOpponent({
    /* engine/servertable.js's seek: `ranked` rides on every ask */
    seek: q => Promise.resolve(quit).then(() => ST.seek(door, {...q, ranked, ...(lean ? {lean: true} : {})})),
    /* a match sits as a joiner; the table this seek opened is sat at as its creator */
    open: (table, matched) => netReady().then(() => S.openNetworked({how: lean ? "lean-join" : "server-join", code: table, hero, manual: MANUAL, ...door, ...(lean ? peerSeam() : {}), keep: S.pageStore(root), ...(matched ? {} : {role: "creator"}), ...(lean ? {line: () => root.DawnUIFriend.pipe(root)} : {}), tune: {pollMs: 20000, fallbackMs: 2000}}, root).start()),
    setTimer: (f, ms) => setTimeout(f, ms), clearTimer: h => clearTimeout(h)
  }, hooks);
}

function App(){
  const P = root.htmPreact, html = P.html, useState = P.useState, useEffect = P.useEffect;
  const K = root.DawnUIFlow, cat = K.catalog, D = dir(), S = root.DawnUISession, FR = root.DawnUIFriend;
  const st = useState(() => { const q = fromQuery(root.location && root.location.search, root.location && root.location.hash), o = q.screen === "table" || q.shared ? null : FR.straight(root, q.join);   /* this tab was at a friend's table: straight back to it */
    return {...q, story: !!root.DawnUIStory && root.DawnUIStory.due(root, q, !!(FR.read(root) || S.readSave(root) || savedSeat(root))), who: whoNow(), ...(o ? {screen: "f9", kind: "rejoin", v: "rejoin", hero: o.hero, straight: o, rj: {code: o.code, friend: o}} : {})}; }), s = st[0], setS = st[1];
  const tk = useState(0), bump = () => tk[1](n => n + 1);
  const nav = patch => setS(x => ({...x, ...patch}));
  /* what a table says after it was opened (`id` = s.seat then): to the page, or to where it was parked meanwhile */
  const into = id => patch => setS(x => x.park && x.park.seat === id ? {...x, park: {...x.park, ...only(patch, ASIDE)}} : x.seat === id ? {...x, ...patch} : x);
  const seats = P.useRef(0), newSeat = () => { const id = ++seats.current; nav({seat: id}); return id; };
  /* late: the engine is not here yet. `later(f)` runs f now, or the moment it is; Back on the waiting screen drops it */
  const lt = useState(!arrived), late = lt[0], setLate = lt[1];
  useEffect(() => { if(!late) return; const here = () => setLate(false); if(arrived) here(); else onArrive.push(here); }, []);
  const later = f => late ? nav({hold: f}) : f();
  useEffect(() => { if(!late && s.hold){ const f = s.hold; nav({hold: null}); f(); } }, [late, s.hold]);
  /* a plain move clears what the daily and a campaign match fixed; the Circuit's own screens remember where they were opened from */
  /* THE FIELD remembers its own door (M8): its Back returns there even after a game sat from it */
  const go = (screen, patch) => ++rankGen && nav({screen, from: s.screen === "table" ? "f1" : s.screen, ...(/^(f3|f4)$/.test(screen) ? {} : {ctx: null, fixedFoe: null}), mate: null, seatAs: null, row: null, ask: null, choosing: false, finding: false,
    ...(screen === "c7" ? {fieldFrom: /^(sel|c6)$/.test(s.screen) ? s.screen : s.fieldFrom || null} : {}), ...(patch || {})});
  const modes = S.modes(root);
  const dropPre = () => { if(s.pre){ try { s.pre.dispose(); } catch(e){} } };
  const letGo = q => { if(q.net){ try { q.net.dispose(); } catch(e){} } if(q.pub){ try { q.pub.close(); } catch(e){} } };
  const dropNet = () => { if(!(s.park && s.park.kind === "online")) stopFinder(); letGo(s); if(s.ask && s.ask.h) s.ask.h.close(); };
  /* one table at a time: whoever opens, joins or picks up another lets the parked one go */
  const dropPark = () => { if(!s.park) return; if(s.park.kind === "online") stopFinder(); letGo(s.park); nav({park: null}); };
  /* F4: a fresh seed, a fresh coin. A Tutorial's first game seats you first (P15); a hero seated by any door is the Title's hero too (J141) */
  const rememberHero = k => { try { if(k && cat.byKey(k)){ const SS = root.DawnUISession; SS.writeLast({...(SS.readLast() || {}), hero: k}); } } catch(e){} };
  const sit = patch => { rememberHero(patch && patch.hero); return nav({screen: "f4", mode: "hero", seed: newSeed(), choice: null, pre: null, net: null, netErr: null, pub: null, mate: null, seatAs: null, urlFirst: patch && patch.ctx && patch.ctx.kind === "tutorial" ? 0 : null, ...(patch || {})}); };
  /* THE OPENING (Alpha M7b): a raw first visit passes WHO once (name + player id) on its way to Single or Multiplayer */
  const gate = (screen, patch) => s.who && !s.who.welcomed ? go("who", {after: {screen, patch: patch || null}}) : go(screen, patch);
  const Sel = root.DawnUISelect, Id = root.DawnUIIdentity;
  /* J80 (CEO default, user may overrule): a first Single player goes straight to the heroes; WHO waits for Multiplayer and the title chip */
  const single = step => go("sel", {selStep: step || "hero"});
  /* THE CAMPAIGN MATCH: the player chose both heroes and the order (no coin, ALPHA §4) */
  const fight = pk => sit({hero: pk.me, foe: pk.foe, kind: "ai", urlFirst: pk.first ? 0 : 1, ctx: {kind: "camp", first: !!pk.first, from: pk.from === "c7" || pk.from === "c6" ? pk.from : null}, selFirst: !!pk.first, peek: null, fixedFoe: null});
  const draft = () => go("draft", {seed: newSeed()});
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
    toTitle: () => go("f1"), toPlay: () => go("sel", {selStep: "hero"}), toCircuit: () => go("c6"),
    findOpponent: () => startRanked(),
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

  /* a ranked table is sat down at only by a page that stands before its player (B7c): a search behind another game costs nobody anything, and it goes behind one again when its
     player leaves the wait for a practice draft (v9.83: once shown it stayed shown, sat down by itself, and a missed bell was a lost game) */
  useEffect(() => { const n = s.net; if(n && n.show && s.screen !== "table"){ n.show(true); return () => n.show(false); } }, [s.net, s.screen]);
  /* the Sideboard stands open: the table waits for it (J530) */
  useEffect(() => { if(s.net && s.net.siding) s.net.siding(s.screen === "lo"); }, [s.net, s.screen]);
  /* a networked surface in play: re-render on its phases and awaits, and every beat while it waits (the lobby has no event for "the friend arrived"); a parked one too */
  const listen = net => () => {
    if(!net) return;
    const offs = [net.onPhase(bump), net.onAwait(bump)];
    const t = setInterval(bump, 400);
    return () => { offs.forEach(f => f()); clearInterval(t); };
  };
  useEffect(listen(s.net), [s.net]); useEffect(listen(s.park && s.park.net), [s.park && s.park.net]);
  /* BACK on the flow screens (ui/fullscreen.js holdFlow): one listener for the app's life, re-synced on every screen */
  const flowH = P.useRef(null), wish = P.useRef(null);   /* wish: the hero a player wants for the round to come */
  if(!flowH.current) flowH.current = {held: false, skip: 0, screen: () => "f1", h: null};
  flowH.current.screen = () => s.screen === "shared" && !(s.shared && s.shared.sheet) ? "f1" : s.screen;   /* a guest's first page is a front door: back leaves it */
  useEffect(() => { const f = flowH.current; f.h = root.DawnUIFull.holdFlow(root, f); return () => f.h.off(); }, []);
  /* "All card art" (Menu > Fine-tune, off by default): a few seconds in, when the first screen has drawn */
  useEffect(() => { const T = root.DawnUITune, t = T && T.get("allArt") ? root.setTimeout(T.stockArt, 3000) : 0; return () => root.clearTimeout(t); }, [late]);
  useEffect(() => { if(flowH.current.h) flowH.current.h.sync(); });
  useEffect(() => { if(s.shared && s.screen === "f1"){ K.spendLink(root); nav({shared: null}); } }, [s.screen]);
  useEffect(() => { if(!late && s.straight){ nav({straight: null}); backTo(s.straight); } else if(!late && s.screen === "f9" && s.join && !s.net && !s.netErr){ nav({join: null}); openRoom(s.hero, "room-guest", s.join); } }, [late]);
  /* WHERE THE TABLE STANDS (docs/MULTIPLAYER.md "How a table ends" holds every state): the surface's own word (K.netStage), and one more this page adds. A friend's line that went
     before the deal is dialled again, three times ("again"), and only then said ("fail"); a table this phone never sat at is not called again. Nothing below asks the line itself */
  const redialled = P.useRef(0), reached = P.useRef(false);
  const word = s.net || s.netErr ? K.netStage(s.net, s.netErr) : null, lost = !!(s.net && s.guest && s.kind === "phones" && s.net.dropped && /^f[49]$/.test(s.screen) && /^(wait|sit)$/.test(word));
  if(s.net && s.guest && !lost && s.net.here && s.net.here()) reached.current = true;
  const trying = lost && reached.current && redialled.current < 3, stage = trying ? "again" : lost ? "fail" : word;
  /* a reclaimed seat is "playing" before the table's snapshot lands: the TABLE needs the game itself (state), so it waits for it */
  const dealt = !!(s.net && s.net.state && s.net.state());
  useEffect(() => {
    /* the heroes are being drafted (B7b, ui/draft.js), or a page that was loaded again comes back to it */
    if(s.net && s.net.draft && (s.net.draft() || s.net.ranked()) && /^f[49]$/.test(s.screen) && (stage === "draft" || (stage === "sit" && s.kind === "rejoin")))
      nav({screen: stage === "sit" ? "f4" : "draft", mode: "hero", ...(s.net.table && s.net.table() ? {kind: "online", ranked: true} : {kind: "phones"}), rj: null, choosing: false, mate: s.mate || s.net.pick.mate, hero: s.net.pick.hero || s.hero});
    /* two phones between two games (B6c, ui/round.js): the pair's own page, from the way back or from a round one of them never got */
    if(stage === "between" && s.net && s.screen !== "table"){ if(s.net.tag()) nav({net: s.net.pause(), screen: "again", kind: "phones", picking: false}); else if(s.screen !== "again") nav({screen: "again", kind: "phones", rj: null, picking: false, hero: s.net.pick.hero}); return; }
    if(stage === "fail" && /^(f4|draft)$/.test(s.screen) && s.net) return nav({screen: "f9", v: s.kind === "online" ? "server" : "phone"});   /* a lobby that cannot go on says why, whoever sat there (a ranked throw used to stand for ever, v9.50) */
    if(s.screen === "f9" && s.kind === "rejoin"){
      /* a kept game stands on this phone before the other one is found: the table says who is away */
      if((stage === "play" || (stage === "drop" && s.rj && s.rj.friend)) && dealt) nav({screen: "table", session: s.net, game: s.game + 1});
      if(stage === "fail" && /before the deal/.test(s.net && s.net.fault())) return nav({kind: "online", v: "server", ranked: true, rj: null});
      if(stage === "end" && s.net) s.net.forget();   /* it finished while this phone was away: nothing to come back to */
      return;
    }
    if(s.guest && /^(draft|sit|play)$/.test(stage)) K.spendLink(root);
    /* the hero this phone sits down as is the table's to say: a rule may deal it (B6a) */
    if(/^(f9|draft)$/.test(s.screen) && (stage === "sit" || stage === "play")) nav({screen: "f4", mode: "hero", choosing: false, hero: s.net.pick && s.net.pick.hero || s.hero});
    if(/^(f4|draft)$/.test(s.screen) && s.net && stage === "wait" && !(s.net.tag && s.net.tag())) nav({screen: "f9"});   /* the friend went away before the deal: the table waits for the next one */
  }, [stage, s.screen, dealt, s.net]);
  const duo = s.screen === "again" && s.net && s.net.pair ? s.net.pair() : null;
  useEffect(() => { if(!duo) return; const on = () => { if(!duo.ready()) return bump(); const net = s.net.next(wish.current); wish.current = null; if(net) nav({net, screen: "f4", mode: "hero", choosing: false, picking: false, hero: net.pick.hero}); }; on(); return duo.on(on); }, [duo, s.net]);

  useEffect(() => { if(!trying) return; const t = root.setTimeout(() => { redialled.current++; dropNet(); openRoom(s.hero, "room-guest", s.roomCode, null, {key: s.key}); }, 800); return () => root.clearTimeout(t); }, [trying]);
  /* a friends' table, or the one this phone kept (ui/friend.js); Back while it loads lets it go. `more`: the key two strangers made between them, and what is told when this end stands (B6b) */
  const roomKit = id => { const gen = ++rejoinGen; return {nav: id ? into(id) : nav, bump, key: s.key, rules: s.house, peer: peerSeam(), door: serverDoor, manual: MANUAL, still: () => gen === rejoinGen}; };
  const openRoom = (hero, how, code0, rules, more) => { dropPark(); FR.table({...roomKit(newSeat()), ...(rules ? {rules} : {}), ...(more || {})}, hero, how, code0); };
  const backTo = o => { dropPark(); FR.table(roomKit(), o.hero, o.seat === 0 ? "room-host" : "room-guest", o.code, o); };
  const openServer = (hero, ranked, tries, aside) => {
    dropPark(); const id = newSeat(), put = into(id);
    const at = {kind: "online", net: null, netErr: null, hero, ranked: !!ranked, typical: null, tries: tries || 0};
    if(aside) nav({park: {...at, seat: id, note: aside === "rang"}}); else nav({...at, screen: "f9", v: "server", nameAsk: null, finding: false});
    try {
      startFinder(hero, !!ranked, {onSurface: (net, info) => put({net, typical: info.typical}),
        /* the queue says this player has no name (a ranked table needs one): back to the doors with the name sheet, not a dead end */
        onFail: e => { if(e && e.why === "ranked-name"){ stopFinder(); nav({screen: "doors", netErr: null, nameAsk: hero}); } else put({netErr: e || new Error("the server could not be reached")}); }});
    }
    catch(e){ put({netErr: e}); }
  };
  /* THE SEARCH GOES ON (J550): a found opponent who left before the first card is no end of it. It looks again by itself, MORE times; whoever let a bell ring out has left the queue, so nobody meets them again */
  const hunt = s.screen === "f9" ? s : s.park, lapsed = !!hunt && hunt.kind === "online" && hunt.ranked && !!hunt.net && (hunt.tries || 0) < MORE && /left before the deal/.test((hunt.net.fault && hunt.net.fault()) || "");
  useEffect(() => { if(!lapsed) return; stopFinder(); letGo(hunt); openServer(hunt.hero, true, (hunt.tries || 0) + 1, hunt === s.park && (rang.current.k === "search" || hunt.note ? "rang" : "quiet")); }, [lapsed]);

  /* ---- THE PUB (B6b; ui/pub.js holds this page's place in the hall, engine/pub.js the rules of the door) ---- */
  const PU = () => root.DawnUIPub, pubbed = pubOn(), inPub = pubbed && !late && /^(doors|pub)$/.test(s.screen), myName = () => (s.who && s.who.name) || "";
  useEffect(() => {
    if(!inPub) return; let off = null, gone = false;
    root.DawnUILazy.load("net", root).then(() => { if(!gone){ off = PU().enter(bump); bump(); } }, () => {});
    return () => { gone = true; if(off) off(); };
  }, [inPub]);
  /* a table anybody may sit down at, or whoever knows its password (`pass`). `aside`: it stands again behind the game being played */
  const openTable = ({hero, house, welcome, pass}, aside) => {
    const id = newSeat(), put = into(id), at = {kind: "open", hero, house, welcome: !!welcome, pass: pass || "", pub: null, net: null, netErr: null, mate: null, seatAs: null, guest: false, ranked: false};
    if(aside) nav({park: {...at, seat: id}}); else { dropPark(); nav({...at, screen: "f9", v: "open"}); }
    PU().open({hero, rules: house, welcome: !!welcome, word: pass || "", name: myName(), on: bump}).then(pub => setS(x => {   /* closed again before it opened: nobody holds it */
      if((x.park && x.park.seat === id) || (x.seat === id && x.screen === "f9")) return x.park && x.park.seat === id ? {...x, park: {...x.park, pub}} : {...x, pub}; pub.close(); return x; }), e => put({netErr: e || new Error("no table")}));
  };
  /* a new table starts with no password: one left over from the last table would shut everybody out unseen */
  const fresh = any => () => go("house", {kind: "phones", any, pass: "", welcome: false});
  /* off to play the computer; what stands goes on standing. A guest's wait at a friend's table is not one of those */
  const meanwhile = () => s.kind === "online" && s.ranked ? go("draft", {seed: newSeed(), park: only(s, PARKED), kind: "ai", net: null, netErr: null, join: null, guest: false}) : sit({foe: cat.draw(s.hero), kind: "ai", park: only(s, PARKED), join: null, guest: false});
  const unpark = more => nav({...CLEAR, guest: false, ...s.park, park: null, screen: "f9", v: s.park.kind === "online" ? "server" : s.park.kind === "open" ? "open" : "phone", game: s.game + 1, ...(more || {})});
  const stand = s.park || (s.screen === "f9" && s.kind === "open" ? s : null), knocked = stand && stand.pub ? stand.pub.ring() : null, pnet = s.park && s.park.net;
  const pst = pnet || (s.park && s.park.netErr) ? K.netStage(pnet, s.park.netErr) : null, came = !!pnet && (/^(sit|play)$/.test(pst) || ((s.park.kind === "phones" || (s.park.ranked && pnet.table)) && !!pnet.here && pnet.here()));
  const rang = P.useRef({k: null, till: 0});
  const ringK = knocked ? "open" : s.park && s.park.missed ? "missed" : s.park && s.park.pub && s.park.pub.over() ? "missed" : lapsed ? null : /^(fail|between)$/.test(pst) ? "gone" : came ? (s.park.kind === "phones" ? "link" : "search") : s.park && s.park.note ? "on" : null;
  if(!lapsed && rang.current.k !== ringK) rang.current = {k: ringK, till: ringK === "search" ? Date.now() + BELL_MS : 0};
  const ring = !ringK ? null : ringK === "open" ? {k: "open", ...knocked} : ringK === "search" ? {k: "search", ranked: !!s.park.ranked, till: rang.current.till, ms: BELL_MS} : {k: ringK, search: !!(s.park && s.park.kind === "online")};
  useEffect(() => {
    if(!/^(open|link|search)$/.test(ringK || "")) return;
    const A = root.DawnUIAudio; if(A && !A.muted()){ A.cue("bell"); try { if(root.navigator.vibrate) root.navigator.vibrate([40, 90, 40]); } catch(e){} }
    if(ringK !== "search") return;
    const t = root.setTimeout(() => { stopFinder(); letGo(s.park); setS(x => x.park ? {...x, park: {kind: "online", ranked: x.park.ranked, missed: true}} : x); }, BELL_MS); return () => root.clearTimeout(t);
  }, [ringK]);
  /* yes: the game under the bell is where the autosave left it, and the table that stood is the page */
  const sitDown = () => {
    if(s.screen === "table" && s.session && s.session.save) try { s.session.save(s.ctx); } catch(e){}   /* a game nobody has moved in yet is kept too */
    if(ringK !== "open"){ dropPre(); return unpark(); }
    const at = stand, p = at.pub.answer(true); if(!p) return;
    dropPre(); nav({...CLEAR, park: null, pub: null, kind: "phones", v: "phone", screen: "f9", hero: at.hero, house: at.house, welcome: at.welcome, pass: at.pass, guest: false, net: null, mate: p.name || "The other player", seatAs: null, seating: at.pub, sitAt: Date.now(), game: s.game + 1});
    FR.table({...roomKit(newSeat()), rules: at.house, key: p.key, mate: p.name, onWaiting: at.pub.ready}, at.hero, "room-host", p.code);
  };
  const notNow = () => { if(ringK === "on") return nav({park: {...s.park, note: false}}); if(ringK === "open") stand.pub.answer(false); if(s.park){ dropPark(); } else go("doors", {pub: null}); };
  const bell = ring && root.DawnUIPub ? html`<${root.DawnUIPub.Bell} key=${ringK} ring=${ring} playing=${s.screen === "table" && !!s.session && !s.session.networked && !s.session.state().over} onYes=${sitDown} onNo=${notNow} onAgain=${() => { const q = s.park; letGo(q); openTable(q, true); }}/>` : null;
  /* the guest who was told yes has arrived, or this phone's own end never stood: the door is done with */
  const met = !!(s.seating && s.net && s.net.here && s.net.here()), noEnd = !!(s.seating && s.netErr);
  useEffect(() => { if(!met && !noEnd) return; if(noEnd) s.seating.refuse(); else s.seating.close(); nav({seating: null}); }, [met, noEnd]);
  /* the knock: a hero in hand already, so nobody waits for anybody once the answer is yes */
  const knock = (hero, word) => {
    dropPark(); redialled.current = 0; reached.current = false; const row = s.row, name = row.n || "The other player", put = f => setS(x => x.ask && x.ask.at === at ? {...x, ask: {...x.ask, ...f}} : x), at = Date.now();
    const h = PU().ask(row, myName(), word, {onAsk: ms => put({till: Date.now() + ms}), onNo: why => why === "word" ? setS(x => x.ask && x.ask.at === at ? {...x, ask: null, wrong: true} : x) : put({no: why, h: null}),
      onYes: k => { nav({ask: null, row: null, screen: "f9", kind: "phones", guest: true, mate: name, hero, seatAs: {hero, rules: row.r, foe: row.h}, house: null, net: null, netErr: null, sitAt: Date.now()}); FR.table({...roomKit(newSeat()), key: k.key, mate: name}, hero, "room-guest", k.code); }});
    nav({ask: {h, at, till: null, no: null}, choosing: false, wrong: false, word: word || "", hero});
  };
  /* at a stranger's table the rules were read on the list; if the table says the same, the hero chosen there sits down */
  const same = !!(s.seatAs && s.net && s.net.rules && s.net.rules() && root.DawnHouse.sameRules(s.net.rules(), s.seatAs.rules));
  useEffect(() => { if(same && s.screen === "f9" && s.net.awaiting() === "sit"){ if(!s.net.sitDown(s.seatAs.hero)) nav({hero: s.net.pick.hero}); } });
  /* RANKED IS THE DRAFT (v9.83): nobody brings a hero, so the door goes straight to the search. It needs a player name (the referee knows it, `whoAmI` asks); whoever has left the
     page before the answer came is left alone. A slow line does not hold the door: after a second the search opens, and the queue itself sends a player without a name back (`onFail`) */
  const startRanked = () => {
    const at = s.screen, gen = ++rankGen, still = f => () => { if(gen === rankGen && flowH.current.screen() === at){ rankGen++; f(); } }, find = still(() => openServer(titleHero(), true)), ask = still(() => nav({nameAsk: titleHero(), finding: false}));
    nav({finding: true}); root.setTimeout(find, 1200); root.DawnServerTable.whoAmI(serverDoor()).then(w => w && w.name ? find() : ask(), find);
  };
  /* BACK TO YOUR TABLE: claim the saved seat; F9 "rejoin" waits for the table's answer, then the replayed game is the TABLE */
  const rejoin = r => {
    dropPark();
    const gen = ++rejoinGen, hero = (K.readLast() || {}).hero, h0 = hero && cat.byKey(hero) ? hero : cat.list()[0].k;
    nav({screen: "f9", kind: "rejoin", v: "rejoin", net: null, netErr: null, hero: h0, rj: {code: r.code, role: r.role}});
    netReady().then(() => { if(gen !== rejoinGen) return;
      const net = S.openNetworked({how: "server-reclaim", code: r.code, hero: h0, manual: MANUAL, ...serverDoor(), keep: S.pageStore(root), role: r.role, tune: {pollMs: 20000, fallbackMs: 2000}}, root);
      net.start().then(() => { if(gen !== rejoinGen){ try { net.dispose(); } catch(e){} return; } nav({net}); },
        e => { if(gen === rejoinGen) nav({netErr: e || new Error("the table could not be reached")}); });
    }).catch(e => { if(gen === rejoinGen) nav({netErr: e}); });
  };
  const saveName = name => root.DawnServerTable.setName(serverDoor(), name).then(() => openServer(s.nameAsk, true));
  /* a hero picked in F3: the next step depends on what was chosen at F2 */
  const picked = k => {
    if(s.mode === "foe") return sit({foe: k, kind: "ai", peek: null, ...(s.ctx && s.ctx.kind === "tutorial" ? {ctx: null} : {})});   /* a foe that is not the mirror is no tutorial */
    if(s.fixedFoe) return sit({hero: k, foe: s.fixedFoe, kind: "ai", peek: null});
    if(s.kind === "phones" && s.any){ nav({peek: null}); return openTable({...s, hero: k}); }
    if(s.kind === "phones"){ nav({hero: k}); return openRoom(k, "room-host"); }
    if(s.kind === "online") return openServer(k, false);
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
    case "table": body = html`<${root.DawnUITableScreen.TableScreen} key=${s.game} query=${s.query} session=${s.session} held=${!!bell}
      ctx=${s.ctx} again=${s.again} ended=${s.ended} pace=${s.pace} onExit=${leave}/>`; break;
    case "replay": body = html`<${root.DawnUIReplay.Screen} key=${s.game} ...${s.replay} pace=${s.pace} director=${D} onExit=${leave}/>`; break;
    case "look": body = html`<${root.DawnUIShelf.Page} key=${s.game} look=${s.look} pace=${s.pace} onExit=${leave} onClose=${() => go("c3", {detail: s.look.shelf, look: null})}/>`; break;
    case "fail": body = html`<div class="scr"><div class="frame"><div class="failbox"><b>The table could not be dealt.</b><p>${s.why}</p><button class="btn" data-tap data-b="back" onClick=${() => go("f1")}>Back to the title</button></div></div></div>`; break;
    case "c1": case "c2": case "c3": case "c4": case "c6": case "c7": case "c8": {
      const CV = root.DawnUICircuitView, CP = root.DawnUICircuitPlay, C = {c1: CV.C1, c2: CV.C2, c3: CV.C3, c4: CV.C4, c6: CP.C6, c7: CP.C7, c8: CP.C8}[s.screen];
      body = html`<${C} key=${s.screen} nav=${circ} from=${s.screen === "c7" ? s.fieldFrom || s.from : s.from} sheet=${s.sheet} detail=${s.detail} tab=${s.v === "latest" ? "latest" : null}/>`; break;
    }
    case "shared": body = byDemand("review", root.DawnUISend, () => html`<${root.DawnUISend.Page} key=${s.game} look=${s.shared} pace=${s.pace} onLook=${x => nav({shared: x})} onExit=${leave} onPlay=${() => go("f1")}/>`); break;
    case "who": body = html`<${Sel.Who} rec=${s.who} brief=${!!s.after} first=${!s.who.welcomed} onSave=${n => nav({who: Id.setName(null, n)})}
        onContinue=${() => { const w = Id.welcome(null), a = s.after; nav({who: w, after: null}); if(a) go(a.screen, a.patch || undefined); else go("f1"); }}
        onBack=${() => go("f1", {after: null})} onExport=${() => Sel.backup(s.who)}
        onImport=${r => { const w = root.DawnUIBackup.restore(null, r, root.DawnCircuit); if(root.DawnUICircuitView) root.DawnUICircuitView.reload(); wear(); nav({who: w}); return w; }}/>`; break;
    case "sel": body = html`<${Sel.Select} key=${"sel" + (s.selStep || "")} hero=${s.hero} foe=${s.foe} step=${s.selStep} first=${s.selFirst !== false}
        onBack=${() => go("f1")} onFight=${fight} onField=${() => go("c7")} onDraft=${draft}/>`; break;
    /* JOIN (B6b): the list, one table's rules, a hero, the knock; every step's Back is the one before */
    case "pub": if(pubbed){ body = byDemand("net", PU(), () => { const PB = PU(), r = s.row, HU = root.DawnUIHouse, fn = r && r.h ? K.fullName(r.h) : null, own = !!r && r.r.heroes === "own";
        if(!r) return html`<${PB.List} onPick=${x => nav({row: x, word: "", wrong: false})} onBack=${() => go("doors")} onCreate=${fresh(true)} onLink=${fresh(false)}/>`;
        if(s.ask) return html`<${PB.Asking} row=${r} till=${s.ask.till} no=${s.ask.no} onBack=${() => { if(s.ask.h) s.ask.h.close(); nav({ask: null, row: null}); }}/>`;
        if(s.choosing) return html`<${K.Heroes} key="pubhero" mode="hero" current=${s.hero} sub=${(r.n || "A player") + "\u2019s table"} ban=${r.r.ban} onBack=${() => nav({choosing: false})} onPick=${k => knock(k, s.word)}/>`;
        return html`<${HU.Invite} locked=${r.p || s.wrong} wrong=${s.wrong} word=${s.word} rules=${r.r} who=${r.n || "A player"} foe=${fn} onBack=${() => nav({row: null})} onSit=${w => own && !s.wrong ? nav({choosing: true, word: w}) : knock(own ? s.hero : r.h || s.hero, w)}/>`; }); break; }   /* falls through to the doors while the list is closed */
    case "doors": body = html`<${K.Doors} modes=${modes} pub=${pubbed} count=${PU() && inPub ? PU().stand().rows.filter(r => !r.old).length : 0} onBack=${() => go("f1")}
        busy=${!!s.finding} onRanked=${startRanked} onFind=${() => go("f3", {mode: "hero", kind: "online", ranked: false})} onJoin=${() => go("pub")}
        onCreate=${fresh(true)} onLink=${fresh(false)}/>`; break;
    /* A FRIENDS' TABLE AND ITS RULES (B6a, ui/house.js) */
    case "house": { const HU = root.DawnUIHouse;
      body = byDemand("net", HU, () => html`<${HU.Create} rules=${s.house} page=${s.v} pub=${pubbed} any=${!!s.any} welcome=${s.welcome} word=${s.pass} onBack=${() => go("doors")}
        onOpen=${(r, o) => { const w = {house: r, any: o.any, welcome: o.welcome, pass: o.word}; if(!root.DawnHouse.heroless(r)) return go("f3", {mode: "hero", kind: "phones", peek: null, ...w}); nav(w); if(o.any) openTable({...w, hero: s.hero}); else openRoom(s.hero, "room-host", null, r); }}/>`); break; }
    case "f3": body = html`<${K.Heroes} key=${s.mode + (s.peek || "") + (s.fixedFoe || "")} fixedFoe=${s.fixedFoe} mode=${s.mode} current=${s.mode === "foe" ? s.foe : s.hero} peek=${s.peek}
        online=${s.kind === "online" && s.mode !== "foe" && !s.fixedFoe}
        ban=${s.kind === "phones" && s.house ? s.house.ban : null}
        onBack=${() => s.kind === "phones" && s.mode !== "foe" ? go("house") : s.kind === "online" && s.mode !== "foe" ? go("doors") : go(s.mode === "foe" ? "f4" : "f1")} onPick=${picked}/>`; break;
    case "again": { const RD = root.DawnUIRound, i = duo ? duo.info() : null, l = i && i.last, fk = l && l.heroes[1 - s.net.seat], name = K.firstName((cat.byKey(fk) || {}).n) || s.mate || "Your friend";
      if(!i){ body = html`<${Dealing} onBack=${() => go("f1")}/>`; break; }
      body = s.picking && i.hero ? html`<${K.Heroes} key="again" mode="hero" current=${s.hero} sub="Another round" ban=${duo.rules ? duo.rules.ban : null} onBack=${() => nav({picking: false})} onPick=${k => { wish.current = k; nav({picking: false, hero: k}); duo.ask(true); }}/>`
        : html`<${RD.Between} pair=${duo} name=${name} onHero=${() => nav({picking: true})} onNew=${() => { dropNet(); go("doors", {net: null, kind: "ai"}); }} onLeave=${() => { dropNet(); go("f1", {net: null, kind: "ai"}); }}/>`;
      break; }
    /* against the computer (B8, ui/solo.js), or at a table */
    case "draft": body = !s.net ? byDemand("draft", root.DawnUISolo, () => html`<${root.DawnUISolo.Page} key=${s.seed} seed=${s.seed} was=${(s.ctx || {}).was} pace=${s.pace} onBack=${() => go("sel")}
        onDone=${r => sit({hero: r.heroes[0], foe: r.heroes[1], kind: "ai", urlFirst: r.first, peek: null, fixedFoe: null, ctx: {kind: "draft", was: r.was}})}/>`) : s.net.draft && s.net.draft() ? html`<${root.DawnUIDraft.Board} key=${s.game} net=${s.net} name=${s.mate || (s.net.other && s.net.other()) || (s.net.table() ? "The other player" : "Your friend")} onBack=${() => { dropNet(); K.spendLink(root); go("f1", {net: null, netErr: null, join: null, guest: false, kind: "ai"}); }}/>` : html`<${Dealing}/>`; break;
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
          : s.ctx && s.ctx.kind === "camp" && Sel ? Sel.campSeating(s.ctx.first, K.firstName((cat.byKey(s.foe) || {}).n)) : s.ctx && s.ctx.kind === "draft" && Sel ? Sel.campSeating(s.urlFirst === 0, K.firstName((cat.byKey(s.foe) || {}).n), "The draft") : null;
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
      body = html`<${K.SitDown} ctx=${s.ctx} clash=${s.ctx && s.ctx.kind === "draft" ? s.seed : s.net && s.net.draft && s.net.draft() ? "t" + s.game : null} rules=${s.net && s.net.rules ? s.net.rules() : null} chair=${s.net ? s.net.seat : 0} key=${s.hero + foeKey + (s.seed || "") + (seating.text || "") + (seating.choices ? "c" : "")} hero=${s.hero} foe=${foeKey} seating=${seating} net=${!!s.net} director=${D}
        onBack=${() => { if(!s.asked && s.net && s.net.counts && s.net.counts()) return nav({asked: true}); dropPre(); dropNet(); go(s.ctx ? (s.ctx.kind === "daily" ? "c8" : s.ctx.kind === "camp" ? s.ctx.from || "sel" : s.ctx.kind === "draft" ? "sel" : "f1") : "f1", {pre: null, net: null}); }}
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
      const lob = s.net && s.net.lobby && s.net.lobby(), due = K.waitsOn(s.net, K.firstName((cat.byKey(lob && lob.heroes && lob.heroes[1 - s.net.seat]) || {}).n));
      const own = t => { const b = st.get(S.MATCH_KEY(s.hero, foeK, t), null); return b && Array.isArray(b.gearIdx) ? b : S.savedBoard(root, s.hero); };
      body = LO ? html`<${LO.Loadout} key=${s.hero + (foeK || "")} hero=${s.hero} foe=${mine ? foeK : null} first=${first} wait=${due} boards=${mine ? [own(0), own(1)] : null}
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
      const why = String(s.net && s.net.fault && s.net.fault() || "");
      /* THE PUB'S SIDE OF IT (B6b): a table that stands; two strangers' phones finding each other */
      const PB = root.DawnUIPub;
      if(s.kind === "open" && PB){ const shut = () => { dropNet(); go("doors", {pub: null, kind: "ai"}); };
        body = html`<${PB.Standing} table=${s.pub} err=${s.netErr} rules=${s.house} word=${s.pass} onPlay=${meanwhile} onBack=${shut} onAgain=${() => { letGo(s); openTable(s); }}/>`; break; }
      const met2 = s.kind === "phones" && s.mate && PB && (s.guest ? same || /^(fail|again)$/.test(stage) || !(s.net && s.net.rules && s.net.rules()) : true);
      if(met2){ const bad = stage === "fail", up = /not ready/.test(why), here2 = !!(s.net && s.net.here && s.net.here());
        body = html`<${PB.Sitting} name=${s.mate} fail=${bad} gone=${bad && up || (!s.guest && !!(s.net && s.net.empty && s.net.empty()))} late=${!s.guest && !here2 && Date.now() - s.sitAt > COMES_MS} onAgain=${s.guest ? null : () => { dropNet(); openTable(s); }}
          onBack=${() => { dropNet(); if(s.seating) s.seating.refuse(); go(s.guest ? "pub" : "doors", {net: null, netErr: null, seating: null, guest: false, kind: "ai"}); }}/>`; break; }
      /* THE FRIEND'S SIDE (B6a): the table's rules first, then a hero, then down */
      const HU = root.DawnUIHouse, asks = s.guest && s.kind === "phones" && s.net && !/^(fail|again)$/.test(stage) && s.net.awaiting && s.net.awaiting() === "sit", tr = s.net && s.net.rules ? s.net.rules() : null;
      const away = () => { dropNet(); K.spendLink(root); go("f1", {join: null, guest: false, choosing: false, net: null, netErr: null, kind: "ai"}); };
      if(asks && HU && tr){
        const hk = s.net.lobby().heroes[0], down = k => { const why = s.net.sitDown(k); if(!why) nav({choosing: false, hero: s.net.pick.hero}); };
        body = s.choosing && tr.heroes === "own" ? html`<${K.Heroes} key="invited" mode="hero" current=${s.hero} join=${String(s.roomCode || "")} ban=${tr.ban} onBack=${() => nav({choosing: false})} onPick=${down}/>`
          : html`<${HU.Invite} rules=${tr} code=${String(s.roomCode || "")} who=${s.mate} foe=${hk ? K.fullName(hk) : null} wait=${tr.heroes === "same" && !hk} onBack=${away} onSit=${() => tr.heroes === "own" ? nav({choosing: true}) : down(null)}/>`;
        break;
      }
      const here = !lost && !!(s.net && s.net.here && s.net.here()), blind = s.kind === "online" ? !!s.ranked : s.kind === "phones" && (s.guest ? !(s.net && s.net.lobby && s.net.lobby() && s.net.lobby().heroes[1]) : root.DawnHouse.heroless(tr));
      const v = stage === "fail" && !lapsed ? "fail" : s.kind === "online" || s.v === "server" ? "server" : s.v === "quiet" || s.v === "fail" ? s.v : "phone";
      const code = s.roomCode ? String(s.roomCode).toUpperCase() : s.join ? String(s.join).toUpperCase() : "K7QM";
      /* a failure on the PHONE LINK, not the server: a friend room has no server, and a lean seat the server already gave a seat number failed reaching the other phone */
      const peer = s.kind === "phones" || (!!s.ranked && leanRanked() && !!s.net && s.net.seat != null);
      body = html`<${K.Waiting} v=${v} hero=${s.hero} code=${code} linkKey=${s.key} typical=${s.typical} ranked=${!!s.ranked} more=${lapsed || (s.kind === "online" && s.tries > 0)} peer=${peer} guest=${!!s.guest && s.kind === "phones"} here=${here} blind=${blind} rules=${s.kind === "phones" ? tr : null} left=${s.guest ? trying || (redialled.current > 0 && !here) : !!(s.net && s.net.empty && s.net.empty())} end=${FR.ended({why, guest: !!s.guest && s.kind === "phones", online: s.kind === "online", ranked: !!s.ranked && s.kind === "online", peer, change: /before the deal/.test(why) ? ((s.net.channel().rank().result || {}).change || [])[s.net.seat] : null})}
        onBack=${() => { if(s.guest) return away(); dropNet(); go(s.kind === "phones" ? "house" : "doors", {net: null, netErr: null}); }}
        onAgain=${() => { if(s.kind === "online"){ dropNet(); openServer(s.hero, s.ranked); } else if(s.kind === "phones"){ dropNet(); redialled.current = 0; s.guest ? openRoom(s.hero, "room-guest", s.roomCode) : openRoom(s.hero, "room-host"); } else nav({v: "server", netErr: null}); }}
        onLeave=${() => { dropNet(); go("f1", {net: null}); }}
        onPlayAI=${() => { if(!s.guest && stage !== "fail" && (s.net || s.kind === "online")) return meanwhile(); dropNet(); if(s.guest) K.spendLink(root); sit({foe: cat.draw(s.hero), kind: "ai", net: null, guest: false, join: null}); }}/>`;
      break;
    }
    default: { const mate0 = s.net ? null : FR.read(root), mate = FR.ahead(mate0, S.readSave(root)) ? null : mate0, back = mate || (modes.server && !s.net ? savedSeat(root) : null);
      /* J57: a saved single-player game is offered back (a seat at a server table, the rarer and older promise, wins the slot) */
      const saved = back ? null : S.readSave(root);
      const resume = saved ? {hero: saved.rec.hero, foe: saved.rec.foe, go: () => later(() => {
        try { const sess = S.openLocal({query: s.pace != null ? {pace: s.pace} : {}, resume: saved.rec}, root);
          nav({screen: "table", session: sess, query: null, ctx: saved.ctx || null, hero: saved.rec.hero, foe: saved.rec.foe, game: s.game + 1}); }
        catch(e){ S.clearSave(root); fail("Your saved game could not be picked up again: " + String(e && e.message || e) + ". It has been cleared."); }
      })} : null;
      body = html`<${K.Title} back=${back} resume=${resume} onBack=${() => back && later(() => mate ? backTo(mate) : rejoin(back))} onCircuit=${() => go("c6")} onTrain=${tutorial} who=${s.who} onWho=${() => go("who")} onPlay=${() => single("hero")} onMulti=${() => gate("doors")} mine=${s.park && !s.park.missed ? s.park.kind === "online" ? "Your search" : "Your open table" : null} onMine=${() => unpark()} onHero=${() => single("hero")} onRules=${() => nav({rules: true})} onStory=${() => nav({story: true})} onSun=${() => { root.DawnUIPaint.turn("sky"); }}
        onGear=${() => nav({menu: true})} onFull=${() => nav({menu: "full"})}/>`; }
  }
  if(/^(table|replay)$/.test(s.screen) && !waits) return [body, bell ? html`<div class="stage fl ov" data-b="bell-over"><${K.Sprite}/>${bell}</div>` : null];
  return html`<div class=${"stage fl" + (s.menu ? " mopen" : "")} data-screen=${s.screen}><${K.Sprite}/>${body}
    ${s.rules && !waits ? html`<${K.Rules} onTutorial=${tutorial} onClose=${() => nav({rules: false})}/>` : null}
    ${s.asked && s.net && s.net.counts && s.net.counts() ? html`<${root.DawnUIParley.Leave} name=${s.net.other() || "the other player"} onStay=${() => nav({asked: false})} onLeave=${() => { dropNet(); go("f1", {net: null, asked: false}); }}/>` : null}
    ${s.nameAsk ? html`<${K.NameAsk} initial=${s.who && s.who.name} onSave=${saveName} onCancel=${() => nav({nameAsk: null})}/>` : null}
    ${s.menu && !waits ? html`<${K.Menu} variant="title" view=${typeof s.menu === "string" ? s.menu : null} screen="title" director=${D} onStory=${() => nav({menu: false, story: true})} onTold=${told} onClose=${() => nav({menu: false})}/>` : null}${waits ? null : bell}${s.story ? html`<${root.DawnUIStory.Story} onEnd=${() => nav({story: false})}/>` : null}</div>`;
}

/* someone told us what was unclear: the end of a game does not ask again (ui/result.js) */
const told = () => { if(root.DawnUIResult) root.DawnUIResult.told(root); };

/* this phone's player (ui/identity.js): made on the raw first visit; null where the module is missing (a drive's stripped page) */
function whoNow(){ try { return root.DawnUIIdentity ? root.DawnUIIdentity.ensure(null) : null; } catch(e){ return null; } }

function mount(el){
  const P = root.htmPreact, html = P.html;
  if(root.DawnUIPaint) root.DawnUIPaint.apply();   /* again: the found color asks the record, which came after ui/paint.js */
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

return {mount, savedSeat, rejoinWords, session: () => TS() && TS().session(), pager: () => TS() && TS().pager(), director: dir, told, newSeed, Failed, fromQuery};
});
