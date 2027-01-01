/* ============================================================
   ui/circuit.js — DawnUICircuit (alias DawnCircuit): the Circuit's local store and rules
   (docs/crescendo/SCREENS-CIRCUIT.md "The local store" and P1-P10). PURE except load/save/legacyRead (storage in try/catch).
   Every function takes the store and returns a new one; nothing mutates its input. No DOM, no Math.random in the rules
   (the daily deal is the engine's own seeded RNG, engine/rng.js). A number comes from a finished game or the server, never invented.

   API (names are the contract with the screens):
     KEY                       "dawnblade.circuit"; CACHE_KEY "dawnblade.circuit.cache"; FOLD 2000; RANKS the six names (index = rank)
     empty(device?)            a fresh v:1 store (device id random unless given)
     load(storage?)            -> store; store.flag = null | "corrupt" | "newer" | "unavailable" (unavailable: run from memory, tell the
                               player); a missing key is a clean empty store; never throws. storage = Storage | () => Storage
     save(store, storage?)     -> true | false (false: nothing written: no storage, quota, or a newer build owns the key); never throws
     record(store, game, heroes?) -> {store, events} | null  (null: no result, unknown shape, or the id is already recorded: nothing changed);
                               heroes defaults to window.HEROES. Events, in P9 order: {t:"field",at} (M7c: the last half greened) {t:"summit",at} {t:"tier",ch} {t:"rank",hero,from,to}
                               {t:"daily",r,turns} {t:"half",me,foe,first} {t:"rung",foe} {t:"best",which:"fastWin"|"closeWin",value,was} {t:"pair",hero,beaten}
     dailyDeal(day, heroes)    -> {day, me, foe, seed, first} (hero keys; heroes = objects with .k or plain keys); never a mirror
     dayOf(date?)              "YYYY-MM-DD" in New Zealand (engine/nz.js) of a Date or ms (default now); prevDay(day)
     tallies(store, legacy?, server?) -> {ai, people, ranked|null, dummy, total}, each {w,l,d}; server = ladder().you or {you}
     mastery(store, hero, heroes) -> {hero, rank, name, games, wins, beat, n, need:{proven,master,dawnblade}, next:{rank,name,need}|null}
     road(store, heroes)       -> {rungs:[{k,ch,cleared}], tiers:[{ch,rungs,done,total,cleared}], next, summit, done, total}
     streak(store, today)      -> {cur, best, today}   (today = "YYYY-MM-DD")
     bests(store, extra?)      -> {fastWin, closeWin, run, peak, streak, dummy}; extra = {rating, best} (a live server rating, the legacy map)
     cells(games, pick?)       -> {"me|foe|first"|"me|foe|second": {w,l,d}} over ANY receipts; cellKey(me, foe, first) names one
     field(store)              the campaign's cells (Sharp AI games + store.foldCells)
     campaign(store, heroes)   -> {total, green, open:[{me,foe,first}], hero:{k:{green,total}}}; pickUnbeaten(store, heroes, rnd?) -> open half | null
     number(store, id, num)    -> the store with one game's own numbers written beside it ({d, b, h, by}: damage dealt and blocked, the biggest hit and
                               whose it was; ui/tally.js `brief`), or null when there is nothing to write
     owed(store, env?)         -> [ids] of the games without numbers that this phone can still find them for
     lifetime(store, side)     -> {n, known, d, b, h, by, fav: {k, n}|null}: one side's games added up; `known` = the games that have numbers
     legacyRead(storage?)      -> {ai, people, best, mine}: the classic page's dawnblade.aiRecord / dawnblade.best, READ ONLY, never written
     cleanGame(g), cleanStore(raw) the clean-on-load discipline (unknown fields dropped, bad games dropped alone)
   Decisions where the doc is silent (also in test/ui-circuit.test.js): record() takes an optional `heroes`; `best` events are the
   fastWin / closeWin kind only, one per game, fastWin first (run and peak are stored and shown on C1, silent on C5); rank events are for
   BLOODED and above and carry the true from (0 -> 2 is legal); a daily game's `official` is decided HERE (first finished game of its day),
   whatever the caller passed; folded games still count in tallies and mastery games/wins.
   ============================================================ */
(function(root, factory){
  var api = factory(root);
  if(typeof module === "object" && module.exports) module.exports = api;
  root.DawnUICircuit = api;
  root.DawnCircuit = api;
})(typeof self !== "undefined" ? self : this, function(root){

var KEY = "dawnblade.circuit", CACHE_KEY = "dawnblade.circuit.cache", FOLD = 2000, V = 1;
var RANKS = ["UNTRIED", "SPARRED", "BLOODED", "PROVEN", "MASTER", "DAWNBLADE"];
var KINDS = ["ai", "dummy", "daily", "road", "friend", "ranked"], AIK = ["ai", "road", "daily"];
var HOWS = ["life", "concession", "stalemate", "forfeit", "clock"];

function isObj(x){ return !!x && typeof x === "object" && !Array.isArray(x); }
function cnt(n){ return Number.isInteger(n) && n >= 0 ? n : 0; }
function keyOf(h){ return typeof h === "string" ? h : h && h.k; }
function copy(x){ return JSON.parse(JSON.stringify(x)); }

/* how long its player thought (ui/think.js: the shape and what it is for), kept as it was counted or not at all */
function think(t){
  var ks = ["turn", "block", "other"], l = isObj(t) && t.long;
  if(!isObj(t) || !ks.every(function(k){ return Array.isArray(t[k]) && t[k].length === 7; })) return null;
  var o = {s: cnt(t.s), away: cnt(t.away), long: Array.isArray(l) && ks.indexOf(l[2]) >= 0 ? [cnt(l[0]), cnt(l[1]), l[2]] : null};
  ks.forEach(function(k){ o[k] = t[k].map(cnt); });
  return o;
}

function empty(device){
  return {v: V, device: device || "d_" + Math.random().toString(36).slice(2, 10), created: Date.now(), games: [],
    marks: {beat: {}, road: {}, days: {}, best: {fastWin: null, closeWin: null, run: 0, peak: null}, streak: {best: 0}, summit: null},
    folded: {}, foldCells: {}, foldNum: {}, sync: {at: null}, flag: null};
}

/* ---------- days: the game's calendar is New Zealand's (user, 2026-12-27); a day already kept keeps its name ---------- */
function NZ(){ return root.DawnNZ || require("../engine/nz.js"); }
function dayOf(date){
  var t = date == null ? Date.now() : (date instanceof Date ? date.getTime() : +date);
  return NZ().day(t);
}
function prevDay(day){
  var p = day.split("-");
  return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] - 1)).toISOString().slice(0, 10);
}

/* ---------- cleaning ---------- */
/* a game's own numbers (v9.92). A game from before them, or one the phone closed on, has none, and none is not 0 */
function cleanNum(x){
  if(!isObj(x) || ![x.d, x.b, x.h].every(function(n){ return Number.isInteger(n) && n >= 0 && n < 1e5; })) return null;
  return {d: x.d, b: x.b, h: x.h, by: x.h && typeof x.by === "string" && x.by && x.by.length <= 60 ? x.by : null};
}
function cleanGame(g){
  if(!isObj(g)) return null;
  var id = typeof g.id === "string" && g.id && g.id.length <= 120 ? g.id : null;
  if(!id || KINDS.indexOf(g.kind) < 0 || ["w", "l", "d"].indexOf(g.result) < 0) return null;
  if(typeof g.me !== "string" || !g.me || typeof g.foe !== "string" || !g.foe) return null;
  var how = HOWS.indexOf(g.how) >= 0 ? g.how : (g.how == null ? (g.result === "d" ? "stalemate" : "life") : null);
  if(!how) return null;
  var at = typeof g.at === "number" && isFinite(g.at) ? g.at : Date.now();
  var life = Array.isArray(g.life) ? [cnt(g.life[0]), cnt(g.life[1])] : [0, 0];
  var out = {id: id, at: at, kind: g.kind, me: g.me, foe: g.foe,
    level: g.level === "sharp" || g.level === "steady" ? g.level : null, result: g.result, how: how,
    turns: cnt(g.turns), life: life, first: g.first === 1 ? 1 : 0, seed: typeof g.seed === "string" ? g.seed : null,
    day: null, rating: null, dv: typeof g.dv === "string" ? g.dv : ""};
  if(g.kind === "daily"){ out.day = typeof g.day === "string" && /^\d{4}-\d\d-\d\d$/.test(g.day) ? g.day : dayOf(at); out.official = g.official === true; }
  var th = think(g.think); if(th) out.think = th;
  var nm = g.kind !== "dummy" && cleanNum(g.num); if(nm) out.num = nm;
  if(g.kind === "friend" && g.house) out.house = 1;   /* by a house rule (B6a): in the history, and in no count */
  if(g.kind === "ranked" && isObj(g.rating) && isFinite(g.rating.from) && isFinite(g.rating.to)) out.rating = {from: +g.rating.from, to: +g.rating.to};
  return out;
}

function cleanStore(raw){
  if(!isObj(raw) || raw.v !== V) return null;
  var s = empty(typeof raw.device === "string" ? raw.device : undefined);
  s.created = typeof raw.created === "number" ? raw.created : s.created;
  var seen = {};
  (Array.isArray(raw.games) ? raw.games : []).forEach(function(g){
    var c = cleanGame(g); if(c && !seen[c.id]){ seen[c.id] = 1; s.games.push(c); }
  });
  var m = isObj(raw.marks) ? raw.marks : {};
  if(isObj(m.beat)) Object.keys(m.beat).forEach(function(h){ if(Array.isArray(m.beat[h])) s.marks.beat[h] = m.beat[h].filter(function(x, i, a){ return typeof x === "string" && a.indexOf(x) === i; }); });
  if(isObj(m.road)) Object.keys(m.road).forEach(function(k){ if(isObj(m.road[k])) s.marks.road[k] = m.road[k]; });
  if(isObj(m.days)) Object.keys(m.days).forEach(function(d){ if(/^\d{4}-\d\d-\d\d$/.test(d) && isObj(m.days[d]) && ["w", "l", "d"].indexOf(m.days[d].r) >= 0) s.marks.days[d] = m.days[d]; });
  if(isObj(m.best)){
    ["fastWin", "closeWin"].forEach(function(k){ if(isObj(m.best[k])) s.marks.best[k] = m.best[k]; });
    s.marks.best.run = cnt(m.best.run);
    if(isObj(m.best.peak) && isFinite(m.best.peak.rating)) s.marks.best.peak = m.best.peak;
  }
  if(isObj(m.streak)) s.marks.streak.best = cnt(m.streak.best);
  if(isObj(m.summit)) s.marks.summit = m.summit;
  if(isObj(raw.folded)) Object.keys(raw.folded).forEach(function(k){
    if(KINDS.indexOf(k) < 0 || !isObj(raw.folded[k])) return;
    Object.keys(raw.folded[k]).forEach(function(h){
      var c = raw.folded[k][h]; if(!isObj(c)) return;
      (s.folded[k] = s.folded[k] || {})[h] = {w: cnt(c.w), l: cnt(c.l), d: cnt(c.d)};
    });
  });
  if(isObj(raw.foldCells)) Object.keys(raw.foldCells).forEach(function(k){
    var c = raw.foldCells[k]; if(CELL_RE.test(k) && isObj(c)) s.foldCells[k] = {w: cnt(c.w), l: cnt(c.l), d: cnt(c.d)};
  });
  if(isObj(raw.foldNum)) ["solo", "people"].forEach(function(k){
    var x = raw.foldNum[k]; if(isObj(x)) s.foldNum[k] = {known: cnt(x.known), d: cnt(x.d), b: cnt(x.b), h: cnt(x.h), by: cnt(x.h) && typeof x.by === "string" && x.by ? x.by.slice(0, 60) : null};
  });
  if(isObj(raw.sync)) s.sync.at = typeof raw.sync.at === "number" ? raw.sync.at : null;
  return s;
}

/* ---------- storage ---------- */
function pickStorage(storage){
  try {
    var s = storage === undefined ? root.localStorage : storage;
    if(typeof s === "function") s = s();
    return s && typeof s.getItem === "function" ? s : null;
  } catch(e){ return null; }
}
function load(storage){
  var ls = pickStorage(storage), raw;
  if(!ls){ var u = empty(); u.flag = "unavailable"; return u; }
  try { raw = ls.getItem(KEY); } catch(e){ var f = empty(); f.flag = "unavailable"; return f; }
  if(raw == null) return empty();
  var parsed;
  try { parsed = JSON.parse(raw); } catch(e){ var c = empty(); c.flag = "corrupt"; return c; }
  if(isObj(parsed) && typeof parsed.v === "number" && parsed.v > V){ var n = empty(); n.flag = "newer"; return n; }
  var s = cleanStore(parsed);
  if(!s){ var b = empty(); b.flag = "corrupt"; return b; }
  return s;
}
function save(store, storage){
  try {
    var ls = pickStorage(storage);
    if(!ls || !store || store.flag === "newer") return false;
    var held = ls.getItem(KEY);
    if(held != null){ try { var p = JSON.parse(held); if(isObj(p) && typeof p.v === "number" && p.v > V) return false; } catch(e){} }
    var out = Object.assign({}, store); delete out.flag;
    ls.setItem(KEY, JSON.stringify(out));
    return true;
  } catch(e){ return false; }
}
function legacyRead(storage){
  var out = {ai: {w: 0, l: 0, d: 0}, people: {w: 0, l: 0, d: 0}, best: {}, mine: {}}, ls = pickStorage(storage);
  if(!ls) return out;
  function read(k){ try { var r = ls.getItem(k); return r == null ? null : JSON.parse(r); } catch(e){ return null; } }
  function add(t, c){ if(isObj(c)){ t.w += cnt(c.w); t.l += cnt(c.l); t.d += cnt(c.d); } }
  var r = read("dawnblade.aiRecord");
  if(isObj(r) && [1, 2, 3].indexOf(r.v) >= 0){
    if(isObj(r.foes)) Object.keys(r.foes).forEach(function(k){ var f = r.foes[k]; if(isObj(f)){ add(out.ai, f.sharp); add(out.ai, f.steady); } });
    if(isObj(r.mine)) Object.keys(r.mine).forEach(function(k){ var t = {w: 0, l: 0, d: 0}; add(t, r.mine[k]); out.mine[k] = t; });
    if(r.v === 3 && isObj(r.pvp) && isObj(r.pvp.foes)) Object.keys(r.pvp.foes).forEach(function(k){ add(out.people, r.pvp.foes[k]); });
  }
  var b = read("dawnblade.best");
  if(isObj(b)) Object.keys(b).forEach(function(k){ if(isFinite(b[k]) && b[k] >= 0) out.best[k] = +b[k]; });
  return out;
}

/* ---------- the daily deal (P6) ---------- */
function dailyDeal(day, heroes){
  var R = root.DawnRNG || (typeof require === "function" ? require("../engine/rng.js") : null);
  var keys = (heroes || []).map(keyOf).filter(Boolean), N = keys.length;
  if(N < 2 || !R) return null;
  var base = "dawnblade-daily|" + day;
  var a = R.int(R.make(R.seedFrom(base + "|pair")), N);
  var b = R.int(a.rng, N - 1);
  var seed = base + "|match";
  return {day: day, me: keys[a.v], foe: keys[b.v >= a.v ? b.v + 1 : b.v], seed: seed,
    first: R.int(R.make(R.seedFrom(seed + ":rps")), 2).v};
}

/* ---------- counts ---------- */
function zero(){ return {w: 0, l: 0, d: 0}; }
function bump(t, r){ t[r] += 1; }
function foldedSum(store, kinds, hero){
  var t = zero();
  kinds.forEach(function(k){
    var f = store.folded[k]; if(!f) return;
    Object.keys(f).forEach(function(h){ if(hero == null || hero === h){ t.w += f[h].w; t.l += f[h].l; t.d += f[h].d; } });
  });
  return t;
}
function tallies(store, legacy, server){
  var ai = zero(), people = zero(), dummy = zero();
  store.games.forEach(function(g){
    if(g.house) return;
    if(AIK.indexOf(g.kind) >= 0) bump(ai, g.result); else if(g.kind === "friend") bump(people, g.result); else if(g.kind === "dummy") bump(dummy, g.result);
  });
  function plus(t, o){ t.w += o.w; t.l += o.l; t.d += o.d; }
  plus(ai, foldedSum(store, AIK)); plus(people, foldedSum(store, ["friend"])); plus(dummy, foldedSum(store, ["dummy"]));
  if(legacy){ if(legacy.ai) plus(ai, legacy.ai); if(legacy.people) plus(people, legacy.people); }
  var you = server && (server.you || (server.wins != null || server.losses != null ? server : null)), ranked = null;
  if(you) ranked = {w: cnt(you.wins), l: cnt(you.losses), d: cnt(you.draws)};
  var total = zero(); [ai, people, ranked || zero(), dummy].forEach(function(t){ plus(total, t); });
  return {ai: ai, people: people, ranked: ranked, dummy: dummy, total: total};
}

/* ---------- mastery (P4) ---------- */
function rankFrom(games, wins, b, N){
  if(N > 0 && b >= N) return 5;
  if(b >= Math.ceil(2 * N / 3) && N > 0) return 4;
  if(b >= Math.ceil(N / 3) && N > 0) return 3;
  if(wins >= 1) return 2;
  return games >= 1 ? 1 : 0;
}
function heroCounts(store, hero){
  var games = 0, wins = 0;
  store.games.forEach(function(g){
    if(g.me !== hero || g.house) return;
    games++; if(g.result === "w" && g.kind !== "dummy") wins++;
  });
  Object.keys(store.folded).forEach(function(k){
    var c = store.folded[k][hero]; if(!c) return;
    games += c.w + c.l + c.d; if(k !== "dummy") wins += c.w;
  });
  return {games: games, wins: wins, beat: (store.marks.beat[hero] || []).length};
}
function mastery(store, hero, heroes){
  var N = (heroes || []).length, c = heroCounts(store, hero), rank = rankFrom(c.games, c.wins, c.beat, N);
  var need = {proven: Math.ceil(N / 3), master: Math.ceil(2 * N / 3), dawnblade: N};
  var nx = null;
  if(rank < 5){
    var goal = rank < 2 ? 1 : need[["", "", "", "proven", "master", "dawnblade"][rank + 1]];
    nx = {rank: rank + 1, name: RANKS[rank + 1], need: goal};
  }
  return {hero: hero, rank: rank, name: RANKS[rank], games: c.games, wins: c.wins, beat: c.beat, n: N, need: need, next: nx};
}

/* ---------- the road (P5) ---------- */
function road(store, heroes){
  var rungs = (heroes || []).map(function(h){ return {k: keyOf(h), ch: h.ch == null ? null : h.ch, cleared: store.marks.road[keyOf(h)] || null}; });
  var tiers = [];
  rungs.forEach(function(r){
    var t = tiers.filter(function(x){ return x.ch === r.ch; })[0];
    if(!t){ t = {ch: r.ch, rungs: [], done: 0, total: 0, cleared: false}; tiers.push(t); }
    t.rungs.push(r.k); t.total++; if(r.cleared) t.done++;
  });
  tiers.forEach(function(t){ t.cleared = t.total > 0 && t.done === t.total; });
  tiers.sort(function(a, b){ return (a.ch == null ? 99 : a.ch) - (b.ch == null ? 99 : b.ch); });
  var next = rungs.filter(function(r){ return !r.cleared; })[0];
  return {rungs: rungs, tiers: tiers, next: next ? next.k : null, summit: store.marks.summit || null,
    done: rungs.filter(function(r){ return r.cleared; }).length, total: rungs.length};
}

/* ---------- streak and bests (P8) ---------- */
function curStreak(days, today){
  var d = days[today] ? today : prevDay(today), n = 0;
  while(days[d]){ n++; d = prevDay(d); }
  return n;
}
function streak(store, today){
  var cur = curStreak(store.marks.days, today);
  return {cur: cur, best: Math.max(store.marks.streak.best, cur), today: !!store.marks.days[today]};
}
function qualifies(g){ return g.kind === "daily" ? g.official === true : g.kind !== "dummy" && !g.house; }
function runOf(games){
  var best = 0, cur = 0;
  games.filter(qualifies).sort(function(a, b){ return a.at - b.at; }).forEach(function(g){ cur = g.result === "w" ? cur + 1 : 0; if(cur > best) best = cur; });
  return best;
}
/* the run a phone is ON now — its newest qualifying games back to the first that breaks the run — by the SAME rule as the
   best run above (a Dummy game and a second daily try do not count): {kind:"w"|"l"|"d", n} or null. The result sheet's
   "N wins in a row" chip reads it (ui/pad.js chips), so the two can never disagree about which games count. */
function curRun(games){
  var gs = games.filter(qualifies).sort(function(a, b){ return a.at - b.at; }), last = null, n = 0;
  for(var i = gs.length - 1; i >= 0; i--){ var r = gs[i].result; if(last === null){ last = r; n = 1; } else if(r === last) n++; else break; }
  return last ? {kind: last, n: n} : null;
}
/* THE TWO SIDES (J563): the record stands behind the door it was made at. "solo" = against the computer (the Dummy's old games too), "people" = friends and ranked */
var SIDES = {solo: AIK.concat(["dummy"]), people: ["friend", "ranked"]};
function sideOf(kind){ return SIDES.people.indexOf(kind) >= 0 ? "people" : "solo"; }
/* the bests of one side: the games still kept, and a best whose game was folded away long ago, which can only be told as the computer's */
function sideBests(store, side){
  var gs = store.games.filter(function(g){ return sideOf(g.kind) === side && qualifies(g); }), b = store.marks.best, out = {fastWin: null, closeWin: null, run: runOf(gs)};
  var gone = function(x){ return !!x && side === "solo" && !store.games.some(function(g){ return g.at === x.at && g.me === x.me; }); };
  gs.forEach(function(g){
    if(g.result !== "w" || g.how !== "life") return;
    if(!out.fastWin || g.turns < out.fastWin.turns) out.fastWin = g;
    if(g.life[0] >= 1 && (!out.closeWin || g.life[0] < out.closeWin.life[0])) out.closeWin = g;
  });
  var fast = out.fastWin && {turns: out.fastWin.turns, me: out.fastWin.me, foe: out.fastWin.foe}, close = out.closeWin && {life: out.closeWin.life[0], me: out.closeWin.me, foe: out.closeWin.foe};
  if(gone(b.fastWin) && (!fast || b.fastWin.turns < fast.turns)) fast = b.fastWin;
  if(gone(b.closeWin) && (!close || b.closeWin.life < close.life)) close = b.closeWin;
  if(side === "solo" && !store.games.some(function(g){ return sideOf(g.kind) === "people"; })) out.run = Math.max(out.run, b.run);
  return {fastWin: fast, closeWin: close, run: out.run};
}
/* ---------- one game's numbers, and a side's added up (v9.92; the user's wish) ---------- */
function number(store, id, num){
  var c = cleanNum(num), at = -1; store.games.forEach(function(g, i){ if(g.id === id) at = i; });
  if(!c || at < 0 || store.games[at].num || store.games[at].kind === "dummy") return null;
  var s = copy(store); s.flag = store.flag || null; s.games[at].num = c; return s;
}
/* the games without numbers that this phone can still find them for: on the shelf or among the sums (ui/sums.js `fill`, which comes with Look back) */
function owed(store, env){
  var ls = pickStorage(env ? env.localStorage : undefined); if(!ls) return [];
  return store.games.filter(function(g){ if(g.num || g.house || g.kind === "dummy") return false; try { return ls.getItem("dawnblade.shelf." + g.id) != null || ls.getItem("dawnblade.sum." + g.id) != null; } catch(e){ return false; } }).map(function(g){ return g.id; });
}
function plusNum(t, x, n){ t.known += n; t.d += x.d; t.b += x.b; if(x.h > t.h){ t.h = x.h; t.by = x.by; } }
function lifetime(store, side){
  var out = {n: 0, known: 0, d: 0, b: 0, h: 0, by: null, fav: null}, by = {}, met = function(k, n, w, at){ var x = by[k] = by[k] || {k: k, n: 0, w: 0, at: 0}; x.n += n; x.w += w; x.at = Math.max(x.at, at); out.n += n; };
  store.games.forEach(function(g){ if(g.house || g.kind === "dummy" || sideOf(g.kind) !== side) return; met(g.me, 1, g.result === "w" ? 1 : 0, g.at); if(g.num) plusNum(out, g.num, 1); });
  Object.keys(store.folded).forEach(function(k){ if(k === "dummy" || sideOf(k) !== side) return; Object.keys(store.folded[k]).forEach(function(h){ var c = store.folded[k][h]; met(h, c.w + c.l + c.d, c.w, 0); }); });
  var f = (store.foldNum || {})[side]; if(f) plusNum(out, f, f.known);
  /* the hero played most; a tie goes to the one who won more, then to the one played last */
  Object.keys(by).forEach(function(k){ var a = by[k], o = out.fav; if(!o || a.n > o.n || a.n === o.n && (a.w > o.w || a.w === o.w && a.at > o.at)) out.fav = a; });
  return out;
}
function bests(store, extra){
  var b = store.marks.best, peak = b.peak ? b.peak.rating : null;
  if(extra && extra.rating != null && isFinite(extra.rating) && (peak == null || extra.rating > peak)) peak = +extra.rating;
  var dummy = null;
  if(extra && isObj(extra.best)) Object.keys(extra.best).forEach(function(k){ if(dummy == null || extra.best[k] < dummy) dummy = extra.best[k]; });
  return {fastWin: b.fastWin, closeWin: b.closeWin, run: b.run, peak: peak, streak: store.marks.streak.best, dummy: dummy};
}

/* ---------- THE FIELD's cells (Alpha M7b, docs/ALPHA.md §4) ----------
   A cell is one half-box of THE FIELD: your hero x the foe x your turn order. `cells(games)` tallies ANY list of receipts (M7c draws the
   campaign's, M18 the ranked ones); `field(store)` is the campaign's: Sharp AI games (ai, road, daily — the Road's own rule, P10) plus
   the cells of games folded away at FOLD. A half is GREEN at its first win. Mirrors are cells like any other (user, 2026-12-03). */
var CELL_RE = /^[a-z0-9_]+\|[a-z0-9_]+\|(first|second)$/;
function cellKey(me, foe, first){ return me + "|" + foe + "|" + (first ? "first" : "second"); }
function campaignGame(g){ return AIK.indexOf(g.kind) >= 0 && g.level === "sharp" && g.foe !== "dummy"; }
function cells(games, pick){
  var out = {};
  (games || []).forEach(function(g){
    if(!g || (pick && !pick(g)) || ["w", "l", "d"].indexOf(g.result) < 0) return;
    var k = cellKey(g.me, g.foe, g.first === 1); (out[k] = out[k] || zero())[g.result] += 1;
  });
  return out;
}
function field(store){
  var out = cells(store.games, campaignGame);
  Object.keys(store.foldCells || {}).forEach(function(k){ var c = store.foldCells[k], o = (out[k] = out[k] || zero()); o.w += c.w; o.l += c.l; o.d += c.d; });
  return out;
}
/* the campaign over the pool: every hero x every foe (mirrors in) x both orders. -> {total, green, open: [{me, foe, first}], hero: {k: {green, total}}} */
function campaign(store, heroes){
  var keys = (heroes || root.HEROES || []).map(keyOf).filter(Boolean), f = field(store), open = [], per = {}, green = 0;
  keys.forEach(function(me){
    per[me] = {green: 0, total: keys.length * 2};
    keys.forEach(function(foe){ [true, false].forEach(function(first){
      var c = f[cellKey(me, foe, first)];
      if(c && c.w > 0){ green++; per[me].green++; } else open.push({me: me, foe: foe, first: first});
    }); });
  });
  return {total: keys.length * keys.length * 2, green: green, open: open, hero: per};
}
/* "Start random unbeaten campaign match": one open half at random (rnd in [0,1), default Math.random), or null when all are green */
function pickUnbeaten(store, heroes, rnd){
  var o = campaign(store, heroes).open;
  if(!o.length) return null;
  var r = rnd == null ? Math.random() : rnd;
  return o[Math.min(o.length - 1, Math.floor(r * o.length))];
}

/* ---------- record (P1-P9) ---------- */
function record(store, game, heroes){
  var g = cleanGame(game);
  if(!g || store.games.some(function(x){ return x.id === g.id; })) return null;
  heroes = heroes || root.HEROES || [];
  var N = heroes.length, events = [];
  var s = copy(store); s.flag = store.flag || null;
  var m = s.marks;
  var before = heroCounts(s, g.me), rankBefore = rankFrom(before.games, before.wins, before.beat, N);
  var sharpWin = AIK.indexOf(g.kind) >= 0 && g.level === "sharp" && g.result === "w";
  var official = false;
  if(g.kind === "daily"){ official = !m.days[g.day]; g.official = official; }
  var roadBefore = road(s, heroes);
  /* THE FIELD (M7c): a campaign win in a half that had none greens it; the last open half clears the campaign */
  var halfK = cellKey(g.me, g.foe, g.first === 1), fBefore = field(s), newHalf = campaignGame(g) && g.result === "w" && !(fBefore[halfK] && fBefore[halfK].w > 0);
  var openB = newHalf && N > 0 ? campaign(s, heroes).open : [], fieldDone = openB.length === 1 && cellKey(openB[0].me, openB[0].foe, openB[0].first) === halfK;

  s.games.push(g);
  while(s.games.length > FOLD){
    var o = s.games.shift(); if(o.house) continue; var f = (s.folded[o.kind] = s.folded[o.kind] || {});
    (f[o.me] = f[o.me] || zero())[o.result] += 1;
    if(o.num) plusNum(s.foldNum[sideOf(o.kind)] = s.foldNum[sideOf(o.kind)] || {known: 0, d: 0, b: 0, h: 0, by: null}, o.num, 1);
    if(campaignGame(o)){ var ck = cellKey(o.me, o.foe, o.first === 1); (s.foldCells[ck] = s.foldCells[ck] || zero())[o.result] += 1; }
  }

  var newTierCh = null, newRung = false, summit = false, pairAdded = false;
  if(sharpWin){
    var bl = m.beat[g.me] = m.beat[g.me] || [];
    if(bl.indexOf(g.foe) < 0){ bl.push(g.foe); pairAdded = true; }
    if(!m.road[g.foe]){
      m.road[g.foe] = {at: g.at, me: g.me, turns: g.turns, id: g.id}; newRung = true;
      var r1 = road(s, heroes);
      r1.tiers.forEach(function(t, i){ if(t.cleared && !roadBefore.tiers[i].cleared) newTierCh = t.ch; });
      if(N > 0 && r1.next === null && !m.summit){ m.summit = {at: g.at}; summit = true; }
    }
  }
  var today = g.kind === "daily" ? g.day : dayOf(g.at);
  if(official) m.days[g.day] = {r: g.result, turns: g.turns, life: g.life[0], me: g.me, foe: g.foe, id: g.id};
  m.streak.best = Math.max(m.streak.best, curStreak(m.days, today));

  var bestEvent = null;
  if(qualifies(g)){
    var bb = m.best;
    if(g.result === "w" && g.how === "life"){
      if(!bb.fastWin || g.turns < bb.fastWin.turns){
        bestEvent = {t: "best", which: "fastWin", value: g.turns, was: bb.fastWin ? bb.fastWin.turns : null};
        bb.fastWin = {turns: g.turns, me: g.me, foe: g.foe, at: g.at};
      }
      if(g.life[0] >= 1 && (!bb.closeWin || g.life[0] < bb.closeWin.life)){
        if(!bestEvent) bestEvent = {t: "best", which: "closeWin", value: g.life[0], was: bb.closeWin ? bb.closeWin.life : null};
        bb.closeWin = {life: g.life[0], me: g.me, foe: g.foe, at: g.at};
      }
    }
    bb.run = Math.max(bb.run, runOf(s.games));
    if(g.kind === "ranked" && g.rating && (!bb.peak || g.rating.to > bb.peak.rating)) bb.peak = {rating: g.rating.to, at: g.at};
  }

  var after = heroCounts(s, g.me), rankAfter = rankFrom(after.games, after.wins, after.beat, N);
  if(fieldDone) events.push({t: "field", at: g.at});
  if(summit) events.push({t: "summit", at: g.at});
  if(newTierCh !== null) events.push({t: "tier", ch: newTierCh});
  if(rankAfter > rankBefore && rankAfter >= 2) events.push({t: "rank", hero: g.me, from: rankBefore, to: rankAfter});
  if(official) events.push({t: "daily", r: g.result, turns: g.turns});
  if(newHalf) events.push({t: "half", me: g.me, foe: g.foe, first: g.first === 1});
  if(newRung) events.push({t: "rung", foe: g.foe});
  if(bestEvent) events.push(bestEvent);
  if(pairAdded) events.push({t: "pair", hero: g.me, beaten: m.beat[g.me].length});
  return {store: s, events: events};
}

return {KEY: KEY, CACHE_KEY: CACHE_KEY, FOLD: FOLD, RANKS: RANKS, empty: empty, load: load, save: save, record: record,
  cellKey: cellKey, campaignGame: campaignGame, cells: cells, field: field, campaign: campaign, pickUnbeaten: pickUnbeaten,
  dailyDeal: dailyDeal, dayOf: dayOf, prevDay: prevDay, tallies: tallies, mastery: mastery, road: road, streak: streak,
  bests: bests, sideOf: sideOf, sideBests: sideBests, curRun: curRun, runOf: runOf, number: number, owed: owed, lifetime: lifetime, legacyRead: legacyRead, cleanGame: cleanGame, cleanStore: cleanStore};
});
