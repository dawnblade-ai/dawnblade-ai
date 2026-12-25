/* ============================================================
   ui/session.js — DawnUISession: the ONE adapter between the engine and the CRESCENDO shell
   (docs/crescendo/FRAMEWORK.md 4.2). Whatever sits behind it (today a local game against the AI hero; later
   the trainer, a server table, a two-phone table) the screens see the same surface:

       { seat, names, heroKeys, state(), view(), legal(action) -> null|reason, submit(action) -> null|reason,
         subscribe(fn) -> unsubscribe   (fn(state) after every board push),
         onStep(fn) -> unsubscribe      (fn({seat, action, prev, next}) for every accepted action, either seat's),
         heroArt(seat) -> card-art url, heroCard(seat) -> the resolved hero card (the mat's hero cell; null where unknown), start(), dispose(), local }

   NO NEW RULES, NO COPIES: the deal is the page's own (index.html's local table; test/helpers/pagedeal.js) —
   DawnCards.setCDN -> buildMaps(pool) -> DawnGame.parseDeck -> DawnBuild.buildMatch -> DawnJudge.newMatch, and the
   AI seat is DawnLocal.createLocal with DawnSparring.act(search:true). Namespaced engine access only.

   URL (reproducible drives):  ?hero=<k>&foe=<k>&seed=<s>&first=0|1&pace=<ms>  (pace=0: the AI seat runs unpaced).
   THE SEATING SEAM (F4, the coin) AND REMATCH (F7) — for the flow:
     DawnUISession.coinCall(seed, env, choice?) -> {winner: 0|1, first: 0|1|null, needsChoice}
         The local table's own rule (index.html Pregame): a COIN off the match seed (DawnRNG sub-stream seed+":rps") picks the winner
         (0 = the person); the WINNER CHOOSES who goes first (DawnRPS.rpsSeat); the AI as winner always goes first (stated, not a coin).
         needsChoice: the person won and gave no `choice` ("first"|"second"); show the choice, then call it again with it.
         openLocal({query, first: 0|1}) takes the result's `first` (default, unchanged: ?first=1 or seat 0).
     local:  s.rematch({seed?, choice?, first?}) -> a NEW surface (same heroes, a fresh seed, first by the coin; `choice`
         defaults to "first" when the person wins it); it disposes s. The result carries .seating (the call). Not started: call start().
     server / room:  openNetworked option `manual: {throw: true, seat: true}` pauses the lobby at the person's own throw / seating
         call (default: automatic, as before). Then  s.awaiting() -> null|"throw"|"seat",  s.onAwait(fn) -> unsub,
         s.throwNow("rock"|"paper"|"scissors"), s.callSeating("first"|"second") (each returns null or a reason), and s.coin() ->
         {winner: seat|null, first: seat|null, throws} read from the lobby (winner/first are null until decided).
     server only:  s.rematch() -> {want, table, mine, theirs}|null, s.onRematch(fn), s.askRematch(cancel) (the referee decides; both
         must ask; rejects with .why), s.again() -> Promise of a NEW started surface sat at the rematch table (rejects without one).
         A two-phone ROOM has no rematch protocol: rematch() is null and again() rejects (open a new table).
   With no hero/foe in the URL the last choice (localStorage, try/catch) is used, else the first two heroes.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUISession = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

/* how long its player thinks, counted on this phone (ui/think.js); the record keeps it when the game is over */
const watched = (s, env) => { const w = env.DawnUIThink ? env.DawnUIThink.watch(s, env) : null; s.thought = () => w ? w.read() : null; };

const LAST_KEY = "dawnblade.crescendo.last";
/* THE DUMMY LEFT play.html (T1, user 2026-12-12): every foe here is a hero (a mirror is the tutorial); the classic board (?ui=classic) keeps its vanilla pile as the internal regression harness */
/* THE AI SEAT AT A HUMAN PACE (MOTION.md 4.2): one action a tick; a pass is quick, anything announced waits out its beat
   (the slab and the glimpse, ~1.7 s) plus the next think. A function of the action's kind only, never of a clock or a search. */
const BUSY_CAP = 6000, BUSY_POLL = 80;   /* the AI waits for the table's beats at most 6 s a tick, looking every 80 ms */
const aiPace = (prev, a) => !a ? 500 : a.t === "pass" ? 110 : a.t === "defend" ? 900 : 2000;
/* THE PLAYER'S OWN SPEED REACHES THE FOE'S PACE (V7): Menu > Speed shortened the beats, but the foe still took its flat 2 s before every play.
   The think is scaled, read at each tick so a change in the menu counts at once; the beats themselves are still waited out (`busy`). */
const PACE_AT = {quick: .6, instant: .15};
const paceNow = env => { let v = null; try { v = env.localStorage.getItem("dawnui.speed"); } catch(e){} const x = PACE_AT[v] || 1; return (prev, a) => Math.round(aiPace(prev, a) * x); };

/* the page's own storage seam (index.html `store`): the same "dawnblade." keys, so the ?server= door's remembered choice is shared */
function pageStore(env){
  return {
    get(k, f){ try { const v = env.localStorage.getItem("dawnblade." + k); return v == null ? f : JSON.parse(v); } catch(e){ return f; } },
    set(k, v){ try { env.localStorage.setItem("dawnblade." + k, JSON.stringify(v)); } catch(e){} }
  };
}

/* THE COIN, THEN THE WINNER'S CALL (index.html's Pregame, one rule): see the header */
function coinCall(seed, env, choice){
  env = env || root;
  const winner = env.DawnRNG.int(env.DawnRNG.make(env.DawnRNG.seedFrom(String(seed == null ? 0 : seed) + ":rps")), 2).v;
  if(winner === 1) return {winner, first: 1, needsChoice: false};
  const first = choice ? env.DawnRPS.rpsSeat(0, choice) : null;
  return {winner, first, needsChoice: first == null};
}

function parseQuery(search){
  const q = {};
  try { new URLSearchParams(search || "").forEach((v, k) => { q[k] = v; }); } catch(e){}
  return q;
}

/* storage is a convenience and may throw (private window, blocked site data) */
function readLast(){
  try { const o = JSON.parse(root.localStorage.getItem(LAST_KEY) || "null"); return o && typeof o === "object" ? o : null; }
  catch(e){ return null; }
}
function writeLast(o){
  try { root.localStorage.setItem(LAST_KEY, JSON.stringify(o)); return true; } catch(e){ return false; }
}

/* THE AUTOSAVE (J57, tester 2026-12-12: "we need autosave after each move ... once a game is started let's help players see it
   through even if they get interrupted"). ONE slot: a single-player game's recipe (`replay()`: hero, foe, seed, first, askPitch,
   board, actions) plus its ctx (tutorial, daily, campaign), written after every accepted step; the title offers it back; a finished
   game clears it. Resuming re-deals the recipe and re-applies every action through `judge.reduce` (tools/reports.js's replay), so a
   save the rules no longer accept (an update changed them) is refused and dropped, never half-played. Storage may throw: never fatal. */
const SAVE_KEY = "dawnblade.crescendo.save", SAVE_V = 1;
function readSave(env){
  env = env || root;
  try {
    const o = JSON.parse(env.localStorage.getItem(SAVE_KEY) || "null");
    return o && o.v === SAVE_V && o.rec && o.rec.hero && o.rec.foe && o.rec.seed != null && Array.isArray(o.rec.actions) && o.rec.actions.length ? o : null;
  } catch(e){ return null; }
}
function writeSave(env, o){ try { (env || root).localStorage.setItem(SAVE_KEY, JSON.stringify(o)); return true; } catch(e){ return false; } }
function clearSave(env){ try { (env || root).localStorage.removeItem(SAVE_KEY); return true; } catch(e){ return false; } }

/* which match: URL beats the last choice beats the first two heroes; an unknown key falls back to the default */
function choose(q, heroes, last){
  const has = k => heroes.some(h => h.k === k);
  const hasFoe = has;
  const dflt = [heroes[0].k, (heroes[1] || heroes[0]).k];
  const pick = (want, fallback) => has(want) ? want : fallback;
  const hero = pick(q.hero, pick(last && last.hero, dflt[0]));
  const foe  = hasFoe(q.foe) ? q.foe : hasFoe(last && last.foe) ? last.foe : dflt[1];
  const seed = q.seed != null && q.seed !== "" ? String(q.seed) : String(Math.floor(Math.random() * 1e9));
  const first = q.first === "1" ? 1 : 0;
  const pace = q.pace != null && q.pace !== "" && !isNaN(+q.pace) ? Math.max(0, +q.pace) : -1;   /* -1: the human pace; 0: unpaced; N: N ms a tick */
  /* ?pitch=0: the person's pitch zone goes under in the order pitched, unasked (the end phase's (c), CR 4.4.3c, asks by default) */
  return {hero, foe, seed, first, pace, search: q.search !== "0", askPitch: q.pitch !== "0"};   /* ?search=0: the Steady rule policy (a drive's way to tell the AI's own thinking from the shell's) */
}

/* the card pool as the page's own loader builds it (mapDbCard -> buildMaps), registered with the judge */
function openDb(env){
  const pool = env.DAWN_POOL;
  if(!Array.isArray(pool)) throw new Error("the card pool did not load");
  const db = env.DawnCards.buildMaps(pool.filter(c => c && c.name).map(env.DawnCards.mapDbCard));
  env.DawnJudge.setDb(db);
  return db;
}

/* a hero key -> its resolved hero card (the mat's hero cell), or null for a key the page does not hold */
function heroCardOf(env, db, heroes, decks, k){
  const h = k && heroes[k], d = k && decks[k];
  return h && d && db ? env.DawnCards.resolveEntry(db, d.hero, (h.code || "").slice(0, 3) || null) || null : null;
}

/* both seats from the spec, the way index.html deals a local table: the AI seat wears the self-play default loadout; the player
   wears `pick.board` (the sideboard they saved, ui/loadout.js) made legal for this deck by `build.boardFor`, else the default */
/* THE MATCH'S ART (v7.34 at the deal; v8.99 ui/art.js: tokens and heroes too, asked for as soon as both heroes are known). The decks are public
   precon lists, so this tells the network nothing the table does not. A page with no Image (node drills) skips it. */
function preloadArt(env, db, builds, keys){ return env && env.DawnUIArt ? env.DawnUIArt.warm(env, db, builds.concat((keys || []).map(k => listOf(env, db, k))), null) : 0; }
/* a hero's whole printed list as cards (deck, every piece of gear, the hero), before any deal */
function listOf(env, db, k){
  const h = (env.HEROES || []).find(x => x.k === k), d = h && env.DECKS[k] ? env.DawnGame.parseDeck(env.DECKS[k]) : null; if(!d) return null;
  const sa = (h.code || "").slice(0, 3) || null, R = e => env.DawnCards.resolveEntry(db, e, sa);
  return {deck: Object.keys(d).filter(z => z !== "gear" && Array.isArray(d[z])).flatMap(z => d[z].map(R)), gear: d.gear.map(R).concat([R(d.hero)])};
}
let artDb = null;
const dbForArt = env => { if(!artDb){ env.DawnCards.setCDN(env.CDN); artDb = openDb(env); } return artDb; };
/* the seating screen calls this the moment both heroes are known (ui/app.js) */
function warmMatch(env, hero, foe){ try { const A = env.DawnUIArt, db = A && dbForArt(env); return A ? A.warm(env, db, [listOf(env, db, hero), listOf(env, db, foe)], null) : 0; } catch(e){ return 0; } }
/* every picture of every deck (Menu > Fine-tune), as addresses */
function allArt(env){ try { const A = env.DawnUIArt, db = dbForArt(env); return A.urlsOf(db, env.HEROES.map(h => listOf(env, db, h.k)), null); } catch(e){ return []; } }

function deal(pick, env){
  env = env || root;
  env.DawnCards.setCDN(env.CDN);
  const db = openDb(env);
  const heroes = Object.fromEntries(env.HEROES.map(h => [h.k, h]));
  const decks = Object.fromEntries(env.HEROES.filter(h => env.DECKS[h.k]).map(h => [h.k, env.DawnGame.parseDeck(env.DECKS[h.k])]));
  const board = pick.board ? env.DawnBuild.boardFor(heroes[pick.hero], decks[pick.hero], db, pick.board) : null;
  const m = env.DawnBuild.buildMatch({
    heroes: [pick.hero, pick.foe],
    boards: [board || env.DawnBuild.defaultBoard(heroes[pick.hero], decks[pick.hero], db),
             env.DawnBuild.defaultBoard(heroes[pick.foe], decks[pick.foe], db)],
    first: pick.first, seed: pick.seed
  }, {db, heroes, decks});
  preloadArt(env, db, m.builds, m.heroKeys);
  /* the person (seat 0) is asked its pitch order at the end phase's (c); the AI seat never is (CR 4.4.3c, `judge.newMatch`) */
  const state = env.DawnJudge.newMatch({builds: m.builds, names: m.names, heroKeys: m.heroKeys, first: m.first, seed: m.seed,
    askPitch: pick.askPitch ? [true, false] : null});
  /* the hero's resolved card (the mat's hero cell wants the card itself; the bout wants only its art) */
  const card = [pick.hero, pick.foe].map(k => heroCardOf(env, db, heroes, decks, k));
  const art = card.map(r => r && r.img ? r.img : null);
  return {state, names: m.names, heroKeys: m.heroKeys, art, card, board};
}

/* THE SIDEBOARD THIS PHONE KEPT FOR A HERO (v7.32, J7): `dawnblade.loadout.<hero>`, the classic board's own key and shape
   ({gearIdx, cuts}), so a loadout saved there carries over. Read only; `build.boardFor` makes it legal at the deal. */
const LOADOUT_KEY = k => "loadout." + k;
/* M8 (ALPHA §6): A BOARD PER MATCHUP AND TURN ORDER — the select's three keys (your hero, the foe, who goes first). `first` is the
   seat that goes first (0 = you). A matchup with no board of its own wears the hero's board above, else the default. */
const MATCH_KEY = (k, foe, first) => "board." + k + "." + foe + "." + (first === 1 ? "2nd" : "1st");
const okBoard = b => b && typeof b === "object" && Array.isArray(b.gearIdx) ? b : null;
function savedBoard(env, k, foe, first){
  const st = pageStore(env);
  const m = foe != null && (first === 0 || first === 1) ? okBoard(st.get(MATCH_KEY(k, foe, first), null)) : null;
  return m || okBoard(st.get(LOADOUT_KEY(k), null));
}
/* THE SIDEBOARD GUIDE (M8): the player's own notes on a matchup (your hero vs that foe, both turn orders), written after a game,
   shown before the next on F4 and the sideboard screen. Plain text, kept on this phone. */
const GUIDE_KEY = (k, foe) => "guide." + k + "." + foe;
const GUIDE_MAX = 600;
function guideNote(env, k, foe){ const v = pageStore(env).get(GUIDE_KEY(k, foe), ""); return typeof v === "string" ? v : ""; }
function setGuide(env, k, foe, text){ pageStore(env).set(GUIDE_KEY(k, foe), String(text || "").slice(0, GUIDE_MAX)); }

/* THE AI'S THINKING OFF THE FRAME PATH (ui/worker/ai.js). Sharp is one long task; the pace already leaves ~1.7 s between the AI's
   plays, so the answer is asked for the moment a state is reached (a Worker thinks while the slab and the glimpse play) and the
   policy hands the engine THAT answer: DawnSparring.act's own, computed from a structured clone of the same state, so no decision
   changes (test/ui-ai-worker.test.js). `local.js` takes the policy synchronously, so the brain also supplies `later`, the tick
   timer: a tick whose answer is still being thought waits for it (up to WAIT_MS), then the page computes it itself.
   EVERY failure is the old path: no Worker (file:// in Chromium throws or errors), an error, a timeout -> act on the main thread. */
const WAIT_MS = 5000;
function makeBrain(env, pick, getState){
  const W = env.Worker;
  if(!pick.search || typeof W !== "function") return null;
  let w = null;
  try { w = new W(env.DawnUILazy ? env.DawnUILazy.worker(env) : "ui/worker/ai.js"); } catch(e){ return null; }
  let broken = false, id = 0, flight = null, queued = null, cur = null;
  const waiters = new Set();
  const fail = () => { broken = true; flight = queued = cur = null; try { w.terminate(); } catch(e){} [...waiters].forEach(x => x.go()); };
  const post = j => { flight = j; w.postMessage({t: "act", id: j.id, state: j.state, seat: j.seat, search: true}); };
  w.onmessage = ev => {
    const m = ev.data || {};
    if(m.t === "ready") return;
    if(m.t === "error" && m.id == null){ fail(); return; }
    if(!flight || m.id !== flight.id) return;
    const j = flight; flight = null;
    if(m.t === "act"){ j.done = true; j.action = m.action; } else j.failed = true;   /* an error: this state is the page's to compute */
    if(queued){ const q = queued; queued = null; try { post(q); } catch(e){ fail(); } }
    [...waiters].forEach(x => { if(x.j === j) x.go(); });
  };
  w.onerror = fail; w.onmessageerror = fail;
  try { w.postMessage({t: "init", cdn: env.CDN}); } catch(e){ fail(); return null; }
  return {
    /* a state was reached: think about the AI seat's answer to it (the latest wins; one job at a time) */
    request(st, seat){
      if(broken || !st || st.over) return;
      if(cur && cur.state === st && cur.seat === seat) return;
      const j = cur = {id: ++id, state: st, seat, done: false, failed: false, action: null};
      try { if(flight) queued = j; else post(j); } catch(e){ fail(); }
    },
    /* the policy: the worker's answer for exactly this state and seat, else the page's own */
    policy(st, seat, think){
      if(cur && cur.state === st && cur.seat === seat && cur.done) return cur.action;
      return think(st, seat);
    },
    later(fn, ms){
      const h = {t: null, x: null};
      h.t = setTimeout(() => {
        h.t = null;
        const st = getState(), j = cur;
        if(broken || !j || j.state !== st || j.done || j.failed){ fn(); return; }
        const x = h.x = {j, to: null, go: () => { if(h.x === x){ h.x = null; clearTimeout(x.to); waiters.delete(x); fn(); } }};
        x.to = setTimeout(x.go, WAIT_MS); waiters.add(x);
      }, ms);
      return h;
    },
    cancel(h){ if(!h) return; clearTimeout(h.t); if(h.x){ clearTimeout(h.x.to); waiters.delete(h.x); h.x = null; } },
    dispose(){ broken = true; waiters.forEach(x => clearTimeout(x.to)); waiters.clear(); try { w.terminate(); } catch(e){} }
  };
}


/* ============================================================
   NETWORKED TABLES — a server table (engine/servertable.js) and two phones (engine/room.js) behind the SAME surface.
   Both hand back a CHANNEL ({send, listen, first, close, status, code}), so ONE adapter drives either: it runs the lobby the
   way index.html's TableRoom does (hello, hero, a SEALED throw, the seating, a sideboard, the answers to the seed commitment),
   deals the page's own way (buildMatch), and seats net.js's referee session. NO NEW RULES: every step is the engine's.
   The person's choices are made FOR them until the lobby screens exist: their hero (?hero=), a random throw, "first" if they
   win it, the self-play default loadout (the same stand-in openLocal wears).

   Before the game the surface answers state() === null; phase() says where it is:
     connecting | lobby | playing | ended | closed | fault        onPhase(fn) -> unsubscribe
   (lobby() is the lobby's state, for a screen that wants to say who it waits on.)
   ============================================================ */
const FRAME = {JUDGE: "judge", LOBBY: "lobby", NET: "net"};
const THROWS = ["rock", "paper", "scissors"];

/* o: {how: "server-create"|"server-join"|"server-reclaim"|"room-host"|"room-guest"|"lean-join", code, hero, transport?, keep?, Peer?, tune?, sleep?,
       rand?, now?, build?, throwPick?(round) -> "rock"|"paper"|"scissors", chooser?: "first"|"second", onStatus?} */
function openNetworked(o, env){
  env = env || root;
  let L = env.DawnLobby, N = env.DawnNet;
  const server = /^server/.test(o.how);
  /* M13 S5c, A LEAN RANKED TABLE ("lean-join", app.js's ranked finder): the seat is held at the SERVER (engine/servertable.js `open({lean})`), the game
     is a lean ROOM between the two phones (PeerJS at the table's own id, `DawnRoom.leanIdFor`; seat 0 hosts). The server keeps what a room cannot:
     each seat's lobby commitments, posted BEFORE the foe sees them (`srv.commit`), checked against the foe's before the deal; and each seat's record
     (`srv.submit`) once both decks are open. Its numbers reach the end screen through `channel().rank()`, as a refereed ranked table's do. */
  const leanRk = o.how === "lean-join";
  let host = o.how === "room-host", srv = null, pinning = false, verifying = false, verified = false, recT = null;
  const DIAL_TRIES = o.dialTries || 12, DIAL_MS = o.dialMs || 2500;
  let build = o.build || (L ? L.buildId(env.APP_VER, env.DATA_VER) : null);
  /* S3: on play.html the lobby, the net and the room load when a networked table opens (ui/lazy.js), so `start` waits for them first */
  async function ready(){
    if(!L || !N || !env.DawnRoom){
      if(!env.DawnUILazy) throw Object.assign(new Error("this page cannot open a networked table"), {why: "unavailable"});
      await env.DawnUILazy.load("net", env);
      L = env.DawnLobby; N = env.DawnNet;
    }
    if(build == null) build = L.buildId(env.APP_VER, env.DATA_VER);
  }
  const heroes = Object.fromEntries(env.HEROES.map(h => [h.k, h]));
  const decks = Object.fromEntries(env.HEROES.filter(h => env.DECKS[h.k]).map(h => [h.k, env.DawnGame.parseDeck(env.DECKS[h.k])]));
  const subs = new Set(), steps = new Set(), phs = new Set(), evs = new Set(), events = [];
  let ch = null, seat = host ? 0 : o.how === "room-guest" ? 1 : null, lob = null, spec = null, sess = null, db = null;
  const heroMemo = {};
  /* A ROOM PLAYS THE LEAN PROTOCOL (M13 S3c): each phone steps only its own copy (net.js `createLeanSession`); `deckSeed`
     is this seat's private shuffle, committed in the lobby (`deckc`) and kept on this phone until the game's end (S4).
     A server table and a judged room still play the referee (until S4). */
  const lean = !server;
  let deckSeed = null, revealed = false;
  /* S4, THE REVEAL AND THE AUDIT: at the game's end this seat opens its deck seed (lobby `deckr`); once both are open, this
     phone rebuilds the WHOLE game and replays the log (net.js `auditLean`). `audit` is null until it is decided:
     {ok, steps} | {ok: false, at, seat, why} | {ok: false, forfeit: seat, why} (the foe never opened its deck in REVEAL_MS).
     A failed audit is DISPUTED: S5 sends it to the server referee; nothing here overturns the result on the board. */
  let audit = null, auditT = null, deckShown = false, unpackFn = null;
  const REVEAL_MS = o.revealMs || 90000;
  /* A(3), v7.94: at a lean RANKED table, a phone whose foe went silent (never opened its deck, or the link stayed down mid-game for
     CLAIM_GRACE_MS) posts its HALF record to the server's `claim`; the server forfeits a seat that stays silent (server/referee.js leanClaim) */
  const CLAIM_GRACE_MS = o.claimGraceMs || 20000;
  let clmT = null;
  let phase = "connecting", seedH = null, openK = null, boardK = null, sentSeed = false, reclaimed = o.how === "server-reclaim", lastState = null, dead = false;
  const rand = o.rand;
  const queue = [];   /* net frames that beat the session */
  /* THE LINK, HONESTLY (SCREENS-REJOIN.md): the channel's own status, as the channel last said it. A server table's `status()` is live
     (connecting | waiting | seated | reconnecting | unavailable | closed); a room's is its last onStatus word (connected | closed | error). */
  let linkSt = null; const lks = new Set();
  const onSt = x => { linkSt = x; linkWatch(x); relink(x); lks.forEach(fn => { try { fn(x); } catch(e){} }); if(o.onStatus) o.onStatus(x); };
  /* THE COIN'S SEAM (header): `manual` pauses the lobby at the person's own throw / seating call */
  const manual = o.manual || {}, awaits = new Set(), rmFns = [];
  let waiting = null;
  const holdFor = x => { if(waiting === x) return; waiting = x; awaits.forEach(fn => fn(x)); };
  const done = () => { if(waiting != null){ waiting = null; awaits.forEach(fn => fn(null)); } };
  const setPhase = p => { if(phase === p) return; phase = p; phs.forEach(fn => fn(p)); };
  const emit = e => { if(e.t === "refused-by-host" || e.t === "refused-peer") stuck = "old"; else if(e.t === "diverged" || e.t === "start-mismatch") stuck = "parted"; else if((e.t === "joined" || e.t === "peer-joined") && stuck === "old") stuck = null;
    events.push(e); evs.forEach(fn => fn(e)); };
  let faultWhy = null;
  const fault = why => { faultWhy = why; emit({t: "fault", reason: why}); setPhase("fault"); };

  const say = m => {
    const r = L.reduce(lob, m);
    if(r.error && !r.error.dup) emit({t: "refused", reason: r.error.why});
    if(!r.error) lob = r.state;
    try { ch.send({ch: FRAME.LOBBY, m}); } catch(e){ emit({t: "refused", reason: String(e && e.message || e)}); }
    step();
  };
  const hear = m => {
    const r = L.reduce(lob, m);
    if(r.error && !r.error.dup) emit({t: "refused", reason: r.error.why});
    if(!r.error) lob = r.state;
    step();
  };

  function step(){
    if(dead || !lob || seat == null) return;
    const st = L.stepOf(lob), me = seat;
    if(st === "fault"){ fault(lob.fault); return; }
    if(sess){ endgame(); return; }
    if(phase === "connecting") setPhase("lobby");
    if(reclaimed && st !== "ready") return;   /* a reloaded seat already answered every step; the table replays them */
    if(st === "hero" && lob.heroes[me] == null) return say(L.hero(me, o.hero));
    if(st === "throw"){
      if(lob.seals[me] == null){
        if(manual.throw){ holdFor("throw"); return; }
        const pick = o.throwPick ? o.throwPick(lob.round) : THROWS[Math.floor((rand ? rand() : Math.random()) * 3) % 3];
        const k = L.throwSeal(me, lob.round, pick, rand); openK = k.open; return say(k.seal);
      }
      if(openK && openK.round === lob.round && L.canOpen(lob, me)){ const k = openK; openK = null; return say(k); }
    }
    if(st === "seat" && lob.winner === me && lob.first == null){
      if(manual.seat){ holdFor("seat"); return; }
      return say(L.seating(me, o.chooser || "first"));
    }
    if(st === "board" && lob.boards[me] == null){
      /* the player's saved sideboard (J7), made legal for this deck; the default when none is kept. SEALED first, opened
         once both are sealed (RULING, user, 2026-12-10: no seat sees the foe's board before it has locked its own) */
      if(lob.boardCs[me] == null){
        const b = env.DawnBuild.boardFor(heroes[o.hero], decks[o.hero], db, savedBoard(env, o.hero));
        const k = L.sideboard(me, b.gearIdx, b.cuts || {}, rand); boardK = k.open; return say(k.seal);
      }
      if(boardK && L.canOpenBoard(lob, me)){ const k = boardK; boardK = null; return say(k); }
    }
    /* LEAN: once its board is open, a seat commits to its own deck (the board rides inside the hash). At a lean RANKED table the server
       takes the commitment first (seat 0's seed commitment with it), and only then does the foe see it */
    if(lob.lean && lob.boards[me] != null && lob.deckCs[me] == null && deckSeed == null){
      const k = L.deckCommitMsg(rand, me, lob.boards[me]);
      if(srv) return pinCommit(k);
      deckSeed = k.deckSeed; return say(k.msg);
    }
    /* LEAN RANKED: both decks are committed — nothing is dealt until the server holds the SAME commitments this lobby was shown */
    if(srv && lob.lean && lob.deckCs[0] != null && lob.deckCs[1] != null && !verified) return verifyPins();
    /* the guest (a room's) answers the host's commitment; at a server table each player answers the referee's */
    if(lob.seedC && !sentSeed && (server ? lob.seedGs && lob.seedGs[me] == null : !host && lob.seedG == null)
      && !(lob.lean && (lob.deckCs[0] == null || lob.deckCs[1] == null))){ sentSeed = true; return say(L.seedAnswer(rand, me)); }
    /* LEAN: the host opens its half once the guest has answered (both decks were committed before the answer) */
    if(lob.lean && host && lob.seedG != null && lob.seedH == null && !revealed){ revealed = true; return say(L.seedReveal(seedH, me)); }
    if(st === "ready") begin();
  }

  /* M13 S5c: the server takes this seat's commitment, then the foe is shown it (a refusal or no answer: the table cannot be played) */
  function pinCommit(k){
    if(pinning || dead) return;
    pinning = true;
    srv.commit(k.msg.c, seat === 0 ? lob.seedC : undefined).then(r => {
      if(dead) return;
      if(!r.ok) return fault("The server would not take this seat's deck commitment (" + r.refused + ") — leave and look for another game.");
      deckSeed = k.deckSeed; say(k.msg);
    }, e => { if(!dead) fault("Could not reach the server to commit this seat's deck — leave and look for another game."); });
  }
  /* the foe's commitments as this lobby holds them must be the ones the SERVER holds (the foe posted its own before it sent them here) */
  function verifyPins(){
    if(verifying || verified || dead) return;
    const same = c => !!c && c.seedC === lob.seedC && c.deckCs[0] === lob.deckCs[0] && c.deckCs[1] === lob.deckCs[1];
    /* the seat that committed second already holds both in its own commit's answer: no second ask */
    if(same(srv.lean().commits)){ verified = true; return step(); }
    verifying = true;
    srv.commit(lob.deckCs[seat], seat === 0 ? lob.seedC : undefined).then(r => {
      verifying = false;
      if(dead) return;
      if(r.ok && same(srv.lean().commits)){ verified = true; return step(); }
      fault("The other phone showed this table a deck the server never saw — this ranked game cannot be played. Leave and look for another.");
    }, e => { verifying = false; if(!dead) fault("Could not reach the server to check the other player's deck — leave and look for another game."); });
  }
  /* the record goes to the server once; a seat that records first asks again (the same bytes) until the server has settled the game or the
     lone-record wait is over — each answer is the server's whole account, so the end screen hears the result either way */
  function postRecord(rec, tries){
    if(dead || !srv) return;
    srv.submit(rec).then(r => {
      if(dead) return;
      if(r.ok && r.waiting){
        const left = Number.isFinite(r.wait) ? Math.max(0, r.wait) : 120000, soon = [2000, 4000, 8000][tries];
        recT = setTimeout(() => { recT = null; postRecord(rec, tries + 1); }, soon != null && soon < left ? soon : left + 500);
        return emit({t: "record", state: "waiting"});
      }
      emit(r.ok ? {t: "record", state: r.disputed ? "disputed" : "settled"} : {t: "record", state: "refused", why: r.refused});
    }, e => { if(!dead) emit({t: "record", state: "failed", why: (e && e.why) || "unavailable"}); });
  }
  /* A(3): the lean link dropped mid-game — after a grace with no reconnect, claim; a reconnect calls it off (a half already posted stays on file:
     the game goes on and both records settle it as usual) */
  function linkWatch(x){
    if(!srv || !srv.claim || !lob || !lob.lean || !sess || audit || dead) return;
    if(x === "connected"){ if(clmT){ clearTimeout(clmT); clmT = null; } return; }
    const st = sess.state();
    if((x === "closed" || x === "error") && !clmT && !(st && st.over)) clmT = setTimeout(() => { clmT = null; if(linkSt !== "connected") postClaim(); }, CLAIM_GRACE_MS);
  }
  /* this seat's HALF record (its own deck seed; the foe's as the lobby holds it), asked again until the server settles — a mid-game claim
     stops asking once the link is back */
  function postClaim(){
    if(dead || !srv || !srv.claim || !sess) return;
    const st = sess.state();
    if(linkSt === "connected" && !(st && st.over)) return;
    let half = null;
    try { half = L.leanRecord(lob, sess.log(), {half: seat, deckSeed, match: (ch && ch.code) || null, over: st && st.over, turns: st && st.turn}); } catch(e){ half = null; }
    if(!half) return;
    srv.claim(half, st && Number.isInteger(st.turn) ? st.turn : 0).then(r => {
      if(dead) return;
      if(r.ok && r.waiting){
        if(clmT) clearTimeout(clmT);
        clmT = setTimeout(() => { clmT = null; postClaim(); }, Math.max(0, Number.isFinite(r.wait) ? r.wait : 120000) + 500);
        return emit({t: "record", state: "waiting", claim: true, wait: r.wait});
      }
      emit(r.ok ? {t: "record", state: r.disputed ? "disputed" : "settled", claim: true} : {t: "record", state: "refused", why: r.refused, claim: true});
    }, e => { if(!dead) emit({t: "record", state: "failed", why: (e && e.why) || "unavailable", claim: true}); });
  }
  /* the lean room's channel: a server-held lean seat dials (or, as seat 0, claims) the table's own rendezvous */
  const roomOpts = extra => ({...(srv ? {code: srv.code, id: env.DawnRoom.leanIdFor(srv.code)} : {code: o.code}), ...(o.Peer ? {Peer: o.Peer} : {}), ...extra});
  /* A(4): a room still waiting for its foe is closed by dispose(), so a seat torn down early does not keep the rendezvous id claimed */
  let pendRoom = null;
  /* B2, A GAME SURVIVES A PHONE CALL (ui/friend.js, engine/room.js `hold`): a friends' game is kept on this phone after every move, and its line is
     kept too: whichever phone lost the other calls again by itself. `stuck` says why it cannot go on: old | parted | elsewhere */
  const F = env.DawnUIFriend || null, friend = lean && !leanRk, own = Math.random().toString(36).slice(2);
  let token = o.resume ? o.resume.token : null, awayAt = 0, stuck = null, offs = [], keepSlot = null;
  const slotNow = () => { if(!keepSlot || !sess || stuck === "elsewhere") return; const st = sess.state(); if(st && st.over) F.clear(env); else keepSlot(sess.kept()); };
  function holdLine(){
    if(!friend) return;
    if(F) keepSlot = F.keeper(env, {code: o.code, seat, hero: o.hero, wire: env.DawnWire.WIRE_V, token, own, deckSeed, lob: {...lob, deckRs: lob.deckRs ? [null, null] : lob.deckRs}});
    slotNow();
    if(ch && ch.hold) ch.hold(L.lineKeys(lob, seat));
    if(!env.addEventListener) return;
    const on = (t, k, fn) => { t.addEventListener(k, fn); offs.push(() => t.removeEventListener(k, fn)); }, wake = () => ch && ch.wake && ch.wake();
    on(env, "pagehide", () => ch && ch.bye && ch.bye()); on(env, "pageshow", wake); on(env, "online", wake);
    if(F) offs.push(F.onShow(env, wake));
    if(F) on(env, "storage", e => { if(e.key !== F.KEY || !e.newValue || dead) return; const x = F.read(env); if(x && x.code === o.code && x.own !== own){ stuck = "elsewhere"; try { ch.close(); } catch(_){} } });
  }
  /* the line is back: the guest says how far it is, and a finished game's deck is opened again in case the other phone missed it */
  function relink(x){
    if(!friend || !sess || dead) return;
    if(x !== "connected"){ if(!awayAt) awayAt = Date.now(); return; }
    awayAt = 0;
    if(!host) sess.join();
    if(deckShown) try { ch.send({ch: FRAME.LOBBY, m: L.deckReveal(seat, deckSeed)}); } catch(e){}
  }
  const keepPending = h => { pendRoom = h; if(dead){ try { h.close(); } catch(_){} } };
  async function openLeanRoom(){
    let c = null;
    for(let i = 0; !c; i++){
      let linked = false;
      try { c = await env.DawnRoom.open(roomOpts({host, onHandle: keepPending, onStatus: x => { if(x === "connected") linked = true; if(linked || (x !== "closed" && x !== "error")) onSt(x); }})); }
      catch(e){
        try { if(e && e.handle) e.handle.close(); } catch(_){}
        if(dead) return;
        if(!host && e && e.type === "peer-unavailable" && i + 1 < DIAL_TRIES){ await new Promise(r => setTimeout(r, DIAL_MS)); if(dead) return; continue; }
        return fault((e && e.message) || "Could not reach the other phone.");
      }
    }
    if(dead){ try { c.close(); } catch(_){} return; }
    ch = c;
    lob = L.newLobby({code: srv.code, judge: false, lean: true});
    if(host){ say(L.hello(0, build, true)); const sc = L.seedCommitMsg(rand); seedH = sc.seedH; say(sc.msg); }
    else say(L.hello(1, build, true));
    ch.listen(onFrame);
  }

  function begin(){
    if(lob.lean) return beginLean();
    const spec0 = host ? L.matchSpec(lob, seedH) : L.matchSpec(lob);
    if(!spec0) return fault("The seed did not open its commitment — leave and open a new table.");
    spec = spec0;
    let m, g = null;
    try {
      /* ONLY A ROOM'S HOST DEALS; everybody else builds a BLIND match from the spec (the cards, never the game) for the catalog */
      m = env.DawnBuild.buildMatch(host ? spec0 : {...spec0, seed: "blind|" + spec0.seedC}, {db, heroes, decks});
      /* both seats are people: each is asked its pitch order at the end phase's (c) (CR 4.4.3c) */
      if(host) g = env.DawnJudge.newMatch({builds: m.builds, names: m.names, heroKeys: m.heroKeys, first: m.first, seed: m.seed, askPitch: [true, true]});
    } catch(e){ return fault("Could not deal the match: " + (e.message || e)); }
    preloadArt(env, db, m.builds, m.heroKeys);
    const catalog = env.DawnWire.makeCatalog(m.builds.flatMap(b => [...(b.deck || []), ...(b.gear || []), ...(b.startItem ? [b.startItem.card] : [])]));
    const names = m.names, heroKeys = m.heroKeys;
    sess = N.createSession({
      seat, host, referee: true, check: env.DawnInvariants.errors, reduce: env.DawnJudge.reduce, legal: env.DawnJudge.legal, seal: env.DawnJudge.seal,
      catalog, build, state: host ? g : null,
      send: f => ch && ch.send({ch: FRAME.NET, m: f}),
      onState: (st, info) => {
        if(info && info.action && lastState) steps.forEach(fn => fn({seat: info.seat, action: info.action, prev: lastState, next: st}));
        lastState = st;
        if(st && st.over) setPhase("ended"); else if(phase === "lobby") setPhase("playing");
        subs.forEach(fn => fn(st));
      },
      onEvent: e => emit(e)
    });
    surface.names = names; surface.heroKeys = heroKeys;
    if(ch.setHave) ch.setHave(() => sess.seq());
    queue.splice(0).forEach(f => sess.receive(f));
    if(!host) sess.join();
    lastState = sess.state();
    setPhase("playing");
    subs.forEach(fn => fn(sess.state()));
  }

  /* THE LEAN TABLE: this phone deals ITS OWN copy (its deck in its own shuffle, the foe's in a stranger's order the view
     masks) and steps it; the host only sequences. No phone ever holds the other's hidden cards. */
  function endgame(){
    if(dead || !lob || !lob.lean || !sess || audit) return;
    const st = sess.state();
    if(!st || !st.over) return;
    if(!deckShown && deckSeed != null){ deckShown = true; return say(L.deckReveal(seat, deckSeed)); }
    if(lob.deckRs && lob.deckRs[0] != null && lob.deckRs[1] != null){ if(auditT){ clearTimeout(auditT); auditT = null; } return decide(runAudit()); }
    if(!auditT) auditT = setTimeout(() => { auditT = null;
      if(!audit && !dead){ decide({ok: false, forfeit: 1 - seat, why: "the other phone never opened its deck"}); postClaim(); } }, REVEAL_MS);
  }
  /* S5: once both decks are open the RECORD (lobby.js `leanRecord`) rides on the audit — what the phone submits to the server (S5b) */
  function decide(r){
    let record = null;
    try { const st = sess.state(); record = r.forfeit == null ? L.leanRecord(lob, sess.log(), {match: (ch && ch.code) || null, over: st && st.over, turns: st && st.turn}) : null; } catch(e){ record = null; }
    audit = record ? {...r, record} : r; emit({t: "audit", ...audit});
    if(srv && record) postRecord(record, 0);
  }
  function runAudit(){
    try {
      const sp = L.matchSpec(lob, {deckSeeds: lob.deckRs});
      if(!sp) return {ok: false, at: 0, seat: null, why: "the opened decks do not rebuild this match"};
      const m = env.DawnBuild.buildMatch(sp, {db, heroes, decks});
      const g = env.DawnJudge.newMatch({builds: m.builds, names: m.names, heroKeys: m.heroKeys, first: m.first, seed: m.seed, askPitch: [true, true]});
      const V = env.DawnView;
      const r = N.auditLean({truth: {...g, lean: true}, log: sess.log(), reduce: env.DawnJudge.reduce, common: V.common, leanCopy: V.leanCopy,
        hash: env.DawnWire.hash, level: V.level, unpack: unpackFn, mine: {seat, state: sess.state()}});
      if(r.ok) return {ok: true, steps: r.steps};
      return {ok: false, at: r.at, seat: r.seat, why: r.why};
    } catch(e){ return {ok: false, at: 0, seat: null, why: "the audit could not run: " + (e.message || e)}; }
  }

  function beginLean(back){
    const spec0 = L.matchSpec(lob, {seat, deckSeed});
    if(!spec0) return fault("This phone's deck did not open its own commitment — leave and open a new table.");
    spec = spec0;
    let m, g;
    try {
      m = env.DawnBuild.buildMatch(spec0, {db, heroes, decks});
      g = env.DawnJudge.newMatch({builds: m.builds, names: m.names, heroKeys: m.heroKeys, first: m.first, seed: m.seed, askPitch: [true, true]});
    } catch(e){ return fault("Could not deal the match: " + (e.message || e)); }
    preloadArt(env, db, m.builds, m.heroKeys);
    const C = env.DawnCards, V = env.DawnView;
    const catalog = env.DawnWire.makeCatalog(m.builds.flatMap(b => [...(b.deck || []), ...(b.gear || []), ...(b.startItem ? [b.startItem.card] : [])]));
    /* revealed cards cross slim (a name and its instance fields) and are filled from this phone's card data */
    const pack = a => a && a.rv ? {...a, rv: a.rv.map(r => ({...r, card: C.slimCard(r.card, db)}))} : a;
    const unpack = a => a && a.rv ? {...a, rv: a.rv.map(r => ({...r, card: C.fatCard(r.card, db)}))} : a;
    unpackFn = unpack;
    try { sess = N.createSession({
      seat, host, lean: true, save: slotNow, restore: back || null, reduce: env.DawnJudge.reduce, legal: env.DawnJudge.legal, seal: env.DawnJudge.seal,
      stamp: env.DawnJudge.ownReveals, common: V.common, pack, unpack, catalog, build, state: V.leanCopy(g, seat),
      send: f => ch && ch.send({ch: FRAME.NET, m: f}),
      onState: (st, info) => {
        if(info && info.action && lastState) steps.forEach(fn => fn({seat: info.seat, action: info.action, prev: lastState, next: st}));
        lastState = st;
        if(st && st.over) setPhase("ended"); else if(phase === "lobby") setPhase("playing");
        subs.forEach(fn => fn(st));
        /* after the step returns: the session calls onState BEFORE it logs the commit, and the audit replays the log */
        if(st && st.over) Promise.resolve().then(endgame);
      },
      onEvent: e => emit(e)
    }); } catch(e){ if(back) throw Object.assign(new Error("the kept game no longer replays: " + (e.message || e)), {why: "old-save"}); throw e; }
    surface.names = m.names; surface.heroKeys = m.heroKeys;
    if(ch && ch.setHave) ch.setHave(() => sess.seq());
    holdLine();
    queue.splice(0).forEach(f => sess.receive(f));
    if(!host && !back) sess.join();
    lastState = sess.state();
    setPhase("playing");
    subs.forEach(fn => fn(sess.state()));
  }

  function onFrame(f){
    if(!f || typeof f !== "object" || dead) return;
    if(f.ch === FRAME.JUDGE){
      if(f.seat != null && seat == null){ seat = f.seat; surface.seat = seat; lob = L.newLobby({code: f.code || (ch && ch.code), judge: true}); say(L.hello(seat, build)); }
      return;
    }
    if(f.ch === FRAME.LOBBY){ if(lob) hear(f.m); return; }
    if(f.ch === FRAME.NET){ if(sess) sess.receive(f.m); else queue.push(f.m); }
  }

  const surface = {
    seat: seat == null ? 0 : seat, pick: {hero: o.hero, how: o.how}, names: [null, null], heroKeys: [o.hero, null], networked: true, server,
    phase: () => phase, onPhase: fn => { phs.add(fn); return () => phs.delete(fn); },
    lobby: () => lob, code: () => srv ? srv.code : ch && ch.code,
    /* S4: null until decided (a lean room only): {ok, steps} | {ok: false, at, seat, why} | {ok: false, forfeit, why} */
    audit: () => audit,
    /* a lean ranked table's channel is the room, with the server seat's account beside it (`rank()`: the end screen's numbers; `lean()`) */
    fault: () => faultWhy,
    channel: () => srv ? {...(ch || {}), code: srv.code, rank: srv.rank, lean: srv.lean} : ch,
    /* this phone's own link: null before there is a channel. A server table answers its live status; a room, the last word its channel said */
    link: () => { try { if(server && ch && ch.status) return ch.status(); } catch(e){} return linkSt; },
    linkWhy: () => { try { return ch && ch.closedWhy ? ch.closedWhy() : null; } catch(e){ return null; } },
    onLink: fn => { lks.add(fn); return () => lks.delete(fn); },
    /* a finished (or abandoned) game's seat must not be offered again: the key is deleted from this phone's store; a room has none to forget */
    forget: () => { try { if(friend && F && keepSlot && stuck !== "elsewhere") F.clear(env); if(ch && ch.forget) ch.forget(); } catch(e){} },
    /* WIN BACK A DROPPED ROOM (the guest's side; the host's page keeps its place and takes the same code again). A server table heals
       itself, so it has nothing to do here. Resolves once the new channel is open and the host has been asked for a snapshot of this
       seat's view; rejects with the channel's own error. Never says "back" before the host answered the dial. */
    canRejoin: () => !server && !friend && !host && !!sess && !dead,
    /* a friends' game (B2): kept() it calls back by itself; away() the other phone has been gone a moment, or stuck() says why this cannot go on */
    kept: () => friend && !!sess, stuck: () => stuck, away: () => !!(friend && sess && (stuck || (awayAt && Date.now() - awayAt > 1500))),
    past: () => sess && sess.past ? sess.past() : [], resumed: !!o.resume,
    async rejoin(){
      if(!surface.canRejoin()) throw Object.assign(new Error("nothing to rejoin"), {why: "none"});
      try { ch && ch.close(); } catch(e){}
      const nc = await env.DawnRoom.open(roomOpts({host: false, onStatus: onSt}));
      if(dead){ try { nc.close(); } catch(e){} throw Object.assign(new Error("left the table"), {why: "left"}); }
      ch = nc; nc.listen(onFrame);
      if(nc.setHave) nc.setHave(() => sess.seq());
      linkSt = "connected";
      sess.join();
      return surface;
    },
    state: () => sess ? sess.state() : null,
    /* the referee session's state IS this seat's view; a lean copy is re-masked (its own side stays whole: its own screen) */
    view: () => sess && (lob && lob.lean && env.DawnView ? env.DawnView.reView(sess.state(), seat) : sess.state()),
    legal: a => sess ? env.DawnJudge.legal(sess.state(), a, seat) : "the game has not begun",
    holder: () => sess ? env.DawnJudge.waitingOn(sess.state()) : null,
    submit: a => sess ? sess.submit(a) : "the game has not begun",
    subscribe: fn => { subs.add(fn); return () => subs.delete(fn); },
    onStep: fn => { steps.add(fn); return () => steps.delete(fn); },
    /* A FRIENDLY OR RANKED TABLE has no coach (SCREENS-FLOW F8): the AI never answers for a person's seat there */
    ranked: () => { try { const c = srv || ch; return !!(c && c.rank && c.rank().ranked); } catch(e){ return false; } },
    suggest: () => null,
    events: () => events.slice(), onEvent: fn => { evs.add(fn); return () => evs.delete(fn); },
    heroArt: i => null,
    /* a networked table knows each hero by the key its side carries (public: both sides' heroes are on the table) */
    heroCard: i => { const st = sess && sess.state(), k = st && st.sides && st.sides[i] ? st.sides[i].heroKey : null;
      if(!k) return null; if(!(k in heroMemo)) heroMemo[k] = heroCardOf(env, db, heroes, decks, k); return heroMemo[k]; },
    awaiting: () => waiting, onAwait: fn => { awaits.add(fn); return () => awaits.delete(fn); },
    throwNow(pick){
      if(waiting !== "throw") return "not waiting on a throw";
      if(THROWS.indexOf(pick) < 0) return "a throw is rock, paper or scissors";
      done(); const k = L.throwSeal(seat, lob.round, pick, rand); openK = k.open; say(k.seal); return null;
    },
    callSeating(choice){
      if(waiting !== "seat") return "not waiting on the seating call";
      if(choice !== "first" && choice !== "second") return "first or second";
      done(); say(L.seating(seat, choice)); return null;
    },
    coin: () => lob ? {winner: lob.winner == null ? null : lob.winner, first: lob.first == null ? null : lob.first, throws: lob.throws ? lob.throws.slice() : []} : null,
    /* REMATCH — a server table only (the referee opens a new table once both ask); a room has no protocol for it */
    rematch: () => ch && ch.rematch ? ch.rematch() : null,
    onRematch(fn){ if(ch && ch.onRematch) return ch.onRematch(fn); rmFns.push(fn); return () => { const i = rmFns.indexOf(fn); if(i >= 0) rmFns.splice(i, 1); }; },
    askRematch(cancel){ return ch && ch.askRematch ? ch.askRematch(cancel) : Promise.reject(Object.assign(new Error("no rematch here"), {why: "no-rematch"})); },
    async again(){
      const r = surface.rematch();
      if(!server || !r || !r.table) throw Object.assign(new Error("no rematch table"), {why: "no-rematch"});
      surface.dispose();
      return openNetworked({...o, how: "server-join", code: r.table}, env).start();
    },
    status: () => sess ? sess.status() : phase,
    session: () => sess,
    /* open the channel and begin; resolves with the surface (rejects with the channel's own error: .why) */
    async start(){
      await ready();
      env.DawnCards.setCDN(env.CDN);
      db = openDb(env);
      const common = {onStatus: onSt, ...(o.transport ? {transport: o.transport} : {}), ...(o.keep ? {keep: o.keep} : {}), ...(o.tune ? {tune: o.tune} : {}),
        ...(o.sleep ? {sleep: o.sleep} : {}), ...(o.rand ? {rand: () => 0.5} : {}), ...(o.now ? {now: o.now} : {}), have: () => sess ? sess.seq() : undefined, code: o.code};
      if(leanRk){
        /* the seat first (a ranked seat: the sign-in), then the room in the background: seat 0 waits there for the foe, seat 1 dials it */
        srv = await env.DawnServerTable.sitAt({...common, ...(o.identity ? {identity: o.identity} : {}), ...(o.role ? {role: o.role} : {}), lean: true});
        seat = srv.seat; surface.seat = seat; host = seat === 0;
        openLeanRoom();
      } else if(server){
        const ST = env.DawnServerTable, f = o.how === "server-create" ? ST.startTable : o.how === "server-reclaim" ? ST.reclaim : ST.sitAt;
        /* the page hands its door in (app.js: the transport, the sign-in that binds this seat to a PLAYER, the page's store for the seat keys): a ranked table needs the
           sign-in to be sat at. Nothing here reaches for a default sign-in: a drill that passes none is casual and never asks an auth service. `role` "creator" = the seat a seek opened */
        ch = await f({...common, ...(o.identity ? {identity: o.identity} : {}), ...(o.role ? {role: o.role} : {})});
        rmFns.splice(0).forEach(fn => ch.onRematch && ch.onRematch(fn));
        ch.listen(onFrame);
      } else if(o.resume){
        /* the kept game first, from this phone alone; then the line, which finds the other phone when it can */
        const r = o.resume;
        if(r.wire !== env.DawnWire.WIRE_V) throw Object.assign(new Error("the kept game is another version's"), {why: "old-save"});
        seat = r.seat; surface.seat = seat; host = seat === 0; lob = r.lob; deckSeed = r.deckSeed; awayAt = Date.now();
        beginLean(r.net);
        if(phase === "fault") throw Object.assign(new Error(faultWhy), {why: "old-save"});
        ch = await env.DawnRoom.open(roomOpts({host, token, keep: L.lineKeys(lob, seat), onHandle: keepPending, onStatus: onSt, ...(o.line || {}), ...(o.tune ? {tune: o.tune} : {})}));
        if(dead){ try { ch.close(); } catch(_){} return surface; }
        ch.listen(onFrame);
      } else {
        token = L.newToken();
        if(host && o.line && F) offs.push(F.onShow(env, () => { if(!ch && pendRoom && pendRoom.wake) pendRoom.wake(); }));   /* back from Messages */
        ch = await env.DawnRoom.open({code: o.code, host, ...(o.line || {}), ...(host ? {token} : {}), ...(o.tune ? {tune: o.tune} : {}), ...(o.Peer ? {Peer: o.Peer} : {}), onHandle: keepPending, onStatus: onSt});
        if(dead){ try { ch.close(); } catch(_){} return surface; }
        lob = L.newLobby({code: ch.code, judge: false, lean});
        if(host){ say(L.hello(0, build, lean)); const sc = L.seedCommitMsg(rand); seedH = sc.seedH; say(sc.msg); }
        else say(L.hello(1, build, lean));
        ch.listen(onFrame);   /* last: a host's line counts from the friend's first word (room.js), which is this lobby's to hear */
      }
      return surface;
    },
    dispose(){ dead = true; offs.splice(0).forEach(f => f()); if(auditT){ clearTimeout(auditT); auditT = null; } if(clmT){ clearTimeout(clmT); clmT = null; } if(recT){ clearTimeout(recT); recT = null; } try { ch && ch.close(); } catch(e){} try { if(pendRoom && pendRoom !== ch) pendRoom.close(); } catch(e){} setPhase("closed"); }
  };
  watched(surface, env);
  return surface;
}

/* what the flow may light: each mode reports whether THIS page can run it (a server table needs the door open: index.html's switch) */
function modes(env){
  env = env || root;
  const has = n => !!env[n];
  /* S3: the multiplayer modules may be waiting on the page (ui/lazy.js): a mode they serve lights now, and loads when opened */
  const net = (has("DawnLobby") && has("DawnNet")) || !!(env.DawnUILazy && env.DawnUILazy.can("net", env));
  return {
    local: has("DawnLocal") && has("DawnSparring"),
    /* the ?server= door, read the way index.html does: this phone's remembered choice beats the shipped switch */
    server: has("DawnServerTable") && net && !!env.SERVER_TABLE &&
            env.DawnServerTable.doorOpen(env.DawnServerTable.doorChoice(pageStore(env), env.location && env.location.search), env.SERVER_TABLE.on),
    room: (has("DawnRoom") || !!(env.DawnUILazy && env.DawnUILazy.can("net", env))) && net
  };
}

/* a LOCAL game: seat 0 is the person, seat 1 the AI hero (Sharp) */
function openLocal(opts, env){
  env = env || root;
  const q0 = opts && opts.query ? opts.query : parseQuery(env.location && env.location.search);
  /* a RESUMED game (J57): the saved recipe is the deal; the URL keeps only the shell's switches (pace, search) */
  const res = opts && opts.resume && opts.resume.hero ? opts.resume : null;
  const pick = choose(res ? {...q0, hero: res.hero, foe: res.foe, seed: String(res.seed), first: res.first === 1 ? "1" : "0"} : q0, env.HEROES, readLast());
  /* A SEAT APART (W4, ui/again.js): a second try from the Review, or a finished game laid out again behind its own result. Neither is a game in
     progress: no save slot is written or cleared, and `ended` alone may open a record whose game is over. */
  const apart = !!(res && opts.apart), past = [];
  if(res && (pick.hero !== res.hero || pick.foe !== res.foe)) throw new Error("the saved game's heroes are not on this page");
  if(res) pick.askPitch = res.askPitch === true;
  else if(opts && (opts.first === 0 || opts.first === 1)) pick.first = opts.first;
  /* the player's sideboard (J7, M8): the one saved for this matchup in this turn order, else the hero's; `loadout=default` wears the
     default (a drive's way; the Daily wears the player's own board since M8, J8's ruling). A resumed game wears the board it was dealt. */
  pick.board = res ? res.board || null : q0.loadout === "default" ? null : savedBoard(env, pick.hero, pick.foe, pick.first);
  const dealt = deal(pick, env);
  if(!apart) writeLast({hero: pick.hero, foe: pick.foe});
  const subs = new Set(), steps = new Set(), evs = new Set(), events = [];
  /* THE REPLAY (v7.26): every accepted action, either seat's, in order — with the deal's recipe it IS the game (JUDGE!! sends it) */
  const actions = [];
  if(res){
    let g = dealt.state;
    for(let i = 0; i < res.actions.length; i++){
      const x = res.actions[i], out = env.DawnJudge.reduce(g, x.a, x.s);
      if(out.error) throw new Error("the saved game could not be replayed (move " + (i + 1) + ": " + out.error + ")");
      past.push({seat: x.s, action: x.a, prev: g, next: out.state});
      g = out.state; actions.push({s: x.s, a: x.a});
    }
    if(g.over && !(apart && opts.ended)) throw new Error("the saved game is already over");
    dealt.state = g;
  }
  const think = (st, i) => env.DawnSparring.act(st, i, {search: pick.search});
  let local = null;
  const seat = 0;
  /* only a PACED table has a beat to think behind; unpaced (pace=0) the loop runs to the end now, as it always did */
  const brain = pick.pace !== 0 ? makeBrain(env, pick, () => local && local.state()) : null;
  /* THE AI WAITS FOR THE ANNOUNCER (user, 2026-11-29: "linger ... so the players can have a fair chance to follow"). At the human
     pace the AI's next tick also waits until the table's beats have played out (`busy`, set by the table: the director's queue), up
     to BUSY_CAP ms a tick, so its plays never pile up into an accelerated queue that halves every hold. Never a rule: only WHEN. */
  let busy = null;
  /* …AND FOR A PERSON WHO IS READING (W3): while `held` says a first-time tip, the menu or the notepad is open over a table with nobody else at
     it, the AI's next move waits for as long as that takes, with no cap: nothing is played behind what covers the board. */
  let held = null;
  const timers = brain ? {later: (fn, ms) => brain.later(fn, ms), cancel: h => brain.cancel(h)} : {later: (fn, ms) => setTimeout(fn, ms), cancel: h => clearTimeout(h)};
  const gated = pick.pace < 0 ? {
    later(fn, ms){
      const h = {in: null, w: null, dead: false};
      h.in = timers.later(() => {
        h.in = null; let t0 = Date.now();
        const check = () => { h.w = null; if(h.dead) return; if(held && held()){ t0 = Date.now(); h.w = setTimeout(check, BUSY_POLL); return; } if(busy && Date.now() - t0 < BUSY_CAP && busy()){ h.w = setTimeout(check, BUSY_POLL); return; } fn(); };
        check();
      }, ms);
      return h;
    },
    cancel(h){ if(!h) return; h.dead = true; if(h.in != null) timers.cancel(h.in); if(h.w != null) clearTimeout(h.w); }
  } : brain ? timers : null;
  local = env.DawnLocal.createLocal({
    seat,
    state: dealt.state,
    reduce: env.DawnJudge.reduce,
    legal: env.DawnJudge.legal,
    policy: brain ? (st, i) => brain.policy(st, i, think) : think,
    ...(gated ? {later: gated.later, cancel: gated.cancel} : {}),
    ...(pick.pace < 0 ? {pace: (prev, a) => paceNow(env)(prev, a)} : pick.pace > 0 ? {pace: pick.pace} : {}),
    onStep: e => { actions.push({s: e.seat, a: e.action}); if(brain) brain.request(e.next, 1 - seat); steps.forEach(fn => fn(e)); },
    onEvent: e => { events.push(e); evs.forEach(fn => fn(e)); },
    onState: st => subs.forEach(fn => fn(st))
  });
  const surface = {
    seat, pick,
    names: dealt.names, heroKeys: dealt.heroKeys,
    state: () => local.state(),
    view: () => env.DawnView.view(local.state(), seat),
    legal: a => env.DawnJudge.legal(local.state(), a, seat),
    holder: () => env.DawnJudge.waitingOn(local.state()),
    submit: a => local.submit(a),
    subscribe: fn => { subs.add(fn); return () => subs.delete(fn); },
    onStep: fn => { steps.add(fn); return () => steps.delete(fn); },
    /* the coach: the AI policy's answer for this seat in this state (it can answer anything the judge asks) */
    suggest: () => env.DawnSparring.act(local.state(), seat, {search: true}),
    /* refusals, policy refusals and stalls the local session reported (a drill reads these) */
    events: () => events.slice(),
    /* the deal's recipe and every action since: tools/reports.js replays a JUDGE!! report from this (a copy; the session keeps its own) */
    replay: () => ({hero: pick.hero, foe: pick.foe, seed: pick.seed, first: pick.first, askPitch: !!pick.askPitch, board: dealt.board || null, actions: actions.map(x => ({s: x.s, a: x.a}))}),
    onEvent: fn => { evs.add(fn); return () => evs.delete(fn); },
    /* THE AUTOSAVE (J57): the table calls this after each step with its ctx; a finished game clears the slot instead */
    resumed: !!res,
    /* the steps already played when this seat was opened, handed over once: the notepad and the game log begin where the game did */
    past: () => past.splice(0),
    save: apart ? null : ctx => { const g = local.state(); if(!g || g.over) return clearSave(env); return writeSave(env, {v: SAVE_V, at: Date.now(), ver: env.APP_VER || null, ctx: ctx || null, rec: surface.replay()}); },
    heroArt: i => dealt.art[i],
    heroCard: i => dealt.card[i] || null,
    /* REMATCH: the same heroes, a fresh seed, the first turn by the coin and the winner's call (the AI winner always goes first) */
    rematch(o2){
      o2 = o2 || {};
      const seed = o2.seed != null ? String(o2.seed) : String(Math.floor(Math.random() * 1e9));
      const call = coinCall(seed, env, o2.choice || "first");
      const base = opts && opts.query ? opts.query : parseQuery(env.location && env.location.search);
      const first = o2.first === 0 || o2.first === 1 ? o2.first : call.first;
      surface.dispose();
      const next = openLocal({query: {...base, hero: pick.hero, foe: pick.foe, seed, ...(q0.loadout ? {loadout: q0.loadout} : {})}, first}, env);
      next.seating = call;
      return next;
    },
    /* the table hands its "still announcing" predicate here (null clears it); only the human pace reads it */
    holdWhile: fn => { busy = typeof fn === "function" ? fn : null; },
    waitWhile: fn => { held = typeof fn === "function" ? fn : null; },
    start: () => { if(brain) brain.request(local.state(), 1 - seat); local.start(); },
    dispose: () => { if(brain) brain.dispose(); local.dispose(); },
    local
  };
  watched(surface, env);
  return surface;
}

return {warmMatch, allArt, listOf, openLocal, openNetworked, SAVE_KEY, readSave, writeSave, clearSave, readLast, writeLast, modes, coinCall, pageStore, makeBrain, choose, parseQuery, deal, aiPace, paceNow, LAST_KEY, LOADOUT_KEY, MATCH_KEY, savedBoard, GUIDE_KEY, GUIDE_MAX, guideNote, setGuide, preloadArt};
});
