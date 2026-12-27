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
         Two phones ask for another round by their PAIR (ui/round.js; ui/nettable.js `next`): rematch() is null there and again() rejects.
   With no hero/foe in the URL the last choice (localStorage, try/catch) is used, else the first two heroes.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root, () => require("./nettable.js"));
  else root.DawnUISession = factory(root);
})(typeof self !== "undefined" ? self : this, function(root, netHalf){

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
    return o && o.v === SAVE_V && o.rec && o.rec.hero && o.rec.foe && o.rec.seed != null && Array.isArray(o.rec.actions) ? o : null;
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
  /* `wear` 2: the default gear as v9.43 picks it (J305). A record without it was played in the older default, and is laid out in that */
  const own = k => env.DawnBuild.defaultBoard(heroes[k], decks[k], db, pick.wear !== 2);
  const m = env.DawnBuild.buildMatch({
    heroes: [pick.hero, pick.foe],
    boards: [board || own(pick.hero), own(pick.foe)],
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


/* NETWORKED TABLES live in ui/nettable.js (split out at v9.48, when this file reached its cap), with the two-phone modules (ui/lazy.js, group "net"): the page
   loads that group before it opens one. It is handed what it shares with a local game: the card pool, a hero's card, its art, the board this phone keeps */
let half = null;
function openNetworked(o, env){
  env = env || root;
  const T = env.DawnUINetTable || root.DawnUINetTable || (netHalf && netHalf());
  if(!T) throw Object.assign(new Error("this page cannot open a networked table"), {why: "unavailable"});
  if(!half || half.of !== T) half = {of: T, open: T.make({root, openDb, heroCardOf, preloadArt, savedBoard, watched})};
  return half.open(o, env);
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

/* one step as the record keeps it: whose, what, and in a timed game its seconds and whether the clock played it */
const entryOf = (s, a, t) => ({s, a, ...(t && t.n ? {n: t.n} : {}), ...(t && t.d ? {d: 1} : {})});

/* a LOCAL game: seat 0 is the person, seat 1 the AI hero (Sharp) */
function openLocal(opts, env){
  env = env || root;
  const q0 = opts && opts.query ? opts.query : parseQuery(env.location && env.location.search);
  /* a RESUMED game (J57): the saved recipe is the deal; the URL keeps only the shell's switches (pace, search) */
  const res = opts && opts.resume && opts.resume.hero ? opts.resume : null;
  const pick = choose(res ? {...q0, hero: res.hero, foe: res.foe, seed: String(res.seed), first: res.first === 1 ? "1" : "0"} : q0, env.HEROES, readLast());
  /* A SEAT APART (W4, ui/again.js): a second try from Look back, or a finished game laid out again behind its own result. Neither is a game in
     progress: no save slot is written or cleared, and `ended` alone may open a record whose game is over. */
  const apart = !!(res && opts.apart), past = [];
  if(res && (pick.hero !== res.hero || pick.foe !== res.foe)) throw new Error("the saved game's heroes are not on this page");
  if(res) pick.askPitch = res.askPitch === true;
  else if(opts && (opts.first === 0 || opts.first === 1)) pick.first = opts.first;
  /* the player's sideboard (J7, M8): the one saved for this matchup in this turn order, else the hero's; `loadout=default` wears the
     default (a drive's way; the Daily wears the player's own board since M8, J8's ruling). A resumed game wears the board it was dealt. */
  pick.board = res ? res.board || null : q0.loadout === "default" ? null : savedBoard(env, pick.hero, pick.foe, pick.first);
  pick.wear = res ? res.wear : 2;
  const dealt = deal(pick, env);
  if(!apart) writeLast({hero: pick.hero, foe: pick.foe});
  const subs = new Set(), steps = new Set(), evs = new Set(), events = [];
  /* THE REPLAY (v7.26): every accepted action, either seat's, in order — with the deal's recipe it IS the game (JUDGE!! sends it) */
  const actions = [];
  /* THE PRACTICE CLOCK (B5, ui/rope.js): `time` puts a keeper on this seat; the seconds then ride each entry (`n`, and `d` for a default), so a resumed
     game finds its clock where it stood. A record without them is an untimed game, as every one was before v9.29. */
  let timer = null, busy = null, held = null, local = null;
  const time = clock => { timer = env.DawnUIRope.keeper({env, seat: 0, state: dealt.state, clock, resumed: !!res, held: () => !!(held && held()), busy: () => !!(busy && busy()),
    fault: why => { const e = {t: "clock-fault", reason: String(why)}; events.push(e); evs.forEach(fn => fn(e)); }}); };
  if(res && res.clock && !apart && env.DawnUIRope) time(res.clock);
  if(res){
    let g = dealt.state;
    for(let i = 0; i < res.actions.length; i++){
      const x = res.actions[i], out = timer ? timer.replay(g, x) : env.DawnJudge.reduce(g, x.a, x.s);
      if(out.error) throw new Error("the saved game could not be replayed (move " + (i + 1) + ": " + out.error + ")");
      past.push({seat: x.s, action: x.a, prev: g, next: out.state});
      g = out.state; actions.push(entryOf(x.s, x.a, x));
    }
    if(g.over && !(apart && opts.ended)) throw new Error("the saved game is already over");
    dealt.state = g;
  }
  const think = (st, i) => env.DawnSparring.act(st, i, {search: pick.search});
  const seat = 0;
  /* only a PACED table has a beat to think behind; unpaced (pace=0) the loop runs to the end now, as it always did */
  const brain = pick.pace !== 0 ? makeBrain(env, pick, () => local && local.state()) : null;
  /* THE AI WAITS FOR THE ANNOUNCER (user, 2026-11-29: "linger ... so the players can have a fair chance to follow"). At the human
     pace the AI's next tick also waits until the table's beats have played out (`busy`, set by the table: the director's queue), up
     to BUSY_CAP ms a tick, so its plays never pile up into an accelerated queue that halves every hold. Never a rule: only WHEN. */
  /* …AND FOR A PERSON WHO IS READING (W3): while `held` says a first-time tip, the menu or the notepad is open over a table with nobody else at
     it, the AI's next move waits for as long as that takes, with no cap: nothing is played behind what covers the board. */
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
    reduce: (g, a, who) => timer ? timer.reduce(g, a, who) : env.DawnJudge.reduce(g, a, who),
    legal: env.DawnJudge.legal,
    policy: brain ? (st, i) => brain.policy(st, i, think) : think,
    ...(gated ? {later: gated.later, cancel: gated.cancel} : {}),
    ...(pick.pace < 0 ? {pace: (prev, a) => paceNow(env)(prev, a)} : pick.pace > 0 ? {pace: pick.pace} : {}),
    onStep: e => { actions.push(entryOf(e.seat, e.action, timer && timer.wrote())); if(brain) brain.request(e.next, 1 - seat); steps.forEach(fn => fn(e)); },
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
    submit: a => timer ? timer.submit(a) : local.submit(a),
    /* time this game: before `start`, never a seat apart, never a game already under way */
    timed: apart ? null : clock => { if(!timer && !actions.length && env.DawnUIRope) time(clock); return surface.timer = timer; }, timer,
    subscribe: fn => { subs.add(fn); return () => subs.delete(fn); },
    onStep: fn => { steps.add(fn); return () => steps.delete(fn); },
    /* the coach: the AI policy's answer for this seat in this state (it can answer anything the judge asks) */
    suggest: () => env.DawnSparring.act(local.state(), seat, {search: true}),
    /* refusals, policy refusals and stalls the local session reported (a drill reads these) */
    events: () => events.slice(),
    /* the deal's recipe and every action since: tools/reports.js replays a JUDGE!! report from this (a copy; the session keeps its own) */
    replay: () => ({hero: pick.hero, foe: pick.foe, seed: pick.seed, first: pick.first, askPitch: !!pick.askPitch, board: dealt.board || null, ...(pick.wear === 2 ? {wear: 2} : null), ...(timer ? {clock: {...timer.opts}} : res && res.clock ? {clock: res.clock} : {}), actions: actions.map(x => entryOf(x.s, x.a, x))}),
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
    start: () => { if(brain) brain.request(local.state(), 1 - seat); if(timer) timer.start(local); local.start(); },
    dispose: () => { if(timer) timer.stop(); if(brain) brain.dispose(); local.dispose(); },
    local
  };
  watched(surface, env);
  return surface;
}

return {warmMatch, allArt, listOf, openLocal, openNetworked, SAVE_KEY, readSave, writeSave, clearSave, readLast, writeLast, modes, coinCall, pageStore, makeBrain, choose, parseQuery, deal, aiPace, paceNow, LAST_KEY, LOADOUT_KEY, MATCH_KEY, savedBoard, GUIDE_KEY, GUIDE_MAX, guideNote, setGuide, preloadArt};
});
