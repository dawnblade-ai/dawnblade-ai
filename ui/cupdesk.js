/* ============================================================
   ui/cupdesk.js — DawnUICupDesk: A TOURNAMENT AGAINST THE COMPUTER, AND WHO KEEPS IT (B10, docs/MULTIPLAYER.md 4.5). On demand (ui/lazy.js, group "cup").

     fresh({n, seed, pool, rand}) -> keep      a new one, as it lies in the store: {v, n, seed, names, s: engine/cup.js's state, open: [word], rng, recs: {game: record}, upto, seen: [game watched to its end], counted, at: the word on its door (ui/select.js)}
     read(x, pool) -> keep | null              what lay in the store, if it is a tournament this page can go on with
     open({keep, table, rate, env, save, count}) -> desk     what the board and the bracket ask (ui/cup.js). A table of friends will answer the same questions
       me (0) · state() · name(seat) · eyes() · sealed() (what you sealed in this step) · on(f) · wake() · dispose()
       say(x)          your ban (a hero or null), your pick ([hero, ..]) or your choice -> null, or why not
       match()         your next game: {hero, foe, seed, urlFirst, ctx}, or null
       finish(e)       your game is over, as ui/tablescreen.js wrote it down
       ahead()         the other tables of this round are played now, quietly, so that nobody waits for them
       due() · results()    the games whose end is told by itself, one after another; and, once you are out, the next round's
       watch(i) -> Promise {rec, res, over, me, foe, seen()}     game i, from its first move. `seen`: whoever watches it to its last move says so, and then its end is told on the bracket (J579: leaving early gives nothing away)

   THE OTHER TABLES PLAY REAL GAMES: the same rules, the same decks, the computer's own hand in both seats. A game is its recipe (engine/cup.js `seedOf`), so nothing of it is kept: whoever
   wants to watch it has it played again, move for move. They are laid out in slices of a few milliseconds beside the page, and their pictures are fetched only for a watcher.
   A computer is called after a region of Rathe, and likes the heroes that come from there a little better. Nothing on the page says so.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root, require("../engine/cup.js"), require("../engine/draft.js"), require("../engine/rng.js"));
  else root.DawnUICupDesk = factory(root, root.DawnCup, root.DawnDraft, root.DawnRNG);
})(typeof self !== "undefined" ? self : this, function(root, C, DR, RNG){

var ME = 0, V = 1, SLICE = 6, LONG = 8000, HOME = 12;
/* ms (**CEO**): a secret word, from .. to; all of them shown; a pick, from .. to (seven others pick before you do); one more result comes in */
var BREATH = {seal: [500, 1500], show: 700, pick: [420, 860], fall: 900};
var RATHE = [["Solana", /Light|Warrior/], ["Volcor", /Draconic|^Wizard/], ["Aria", /Elemental|^Guardian/], ["Misteria", /Mystic|Ninja/], ["Metrix", /Mechanologist|Ranger/], ["Savage Lands", /Brute|Guardian/], ["Demonastery", /Shadow|Runeblade|Necromancer|Assassin/]];

function fresh(o){
  var a = RNG.shuffle(RNG.make(o.seed), RATHE.map(function(r){ return r[0]; })), s = C.newCup({id: "solo-" + String(o.seed).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 50), n: o.n, pool: o.pool});
  return s && {v: V, n: o.n, seed: String(o.seed), names: ["You"].concat(a.arr.slice(0, o.n - 1)), s: s, open: [], rng: a.rng, recs: {}, upto: 0, seen: [], counted: false};
}
function read(x, pool){
  try {
    if(!x || x.v !== V || C.SIZES.indexOf(x.n) < 0 || !x.s || x.s.n !== x.n || x.names.length !== x.n || !x.s.pool.every(function(h){ return pool.indexOf(h) >= 0; })) return null;
    C.stepOf(x.s); C.bracket(x.s); C.waitingOn(x.s); return Object.assign({open: [], recs: {}, upto: 0, seen: []}, x);
  } catch(e){ return null; }
}
/* THE TABLES NOBODY SITS AT. One is laid at a time; what is on the screen goes first. o: {env, state(), over(), deal?} -> lay(i): Promise {rec, over, res} */
function layer(o){
  var env = o.env, laid = {}, line = Promise.resolve();
  var recipe = function(i){ var g = C.bracket(o.state())[i]; return {hero: g.heroes[0], foe: g.heroes[1], seed: C.seedOf(o.state(), i), first: g.first, askPitch: false, board: null, wear: 2}; };
  return function lay(i){
    var rec = recipe(i), id = i + "/" + rec.seed; if(laid[id]) return laid[id];
    var run = function(){ return new Promise(function(done){
      var J = env.DawnJudge, SP = env.DawnSparring, quiet = Object.assign(Object.create(env), {DawnUIArt: null}), g = (o.deal || env.DawnUISession.deal)(rec, quiet).state, acts = [], stuck = false;
      var some = function(){
        if(o.over()) return; var t = Date.now();
        while(!g.over && !stuck && Date.now() - t < SLICE){ var w = J.waitingOn(g), a = SP.act(g, w, {search: false}), r = J.reduce(g, a, w); if(r.error || acts.length >= LONG) stuck = true; else { acts.push({s: w, a: a}); g = r.state; } }
        if(!g.over && !stuck) return void env.setTimeout(some, 0);
        /* a game nobody could finish is a draw, and is played again */
        var end = g.over || {winner: null, how: "stalemate"}; done({rec: Object.assign({}, rec, {actions: acts}), over: end, res: {turn: g.turn | 0, life: [g.sides[0].hp | 0, g.sides[1].hp | 0], over: end}});
      };
      some();
    }); };
    laid[id] = line = line.then(run); return laid[id];
  };
}
var howOf = function(h){ return /^conce/.test(h || "") ? "concession" : h === "clock" ? "clock" : "life"; };
/* what the end of game g says to one of its two (ui/result.js) */
function endSay(n, g){ var last = g.round === C.rounds(n) - 1, up = C.roundName(n, g.round + 1); return {w: last ? "You win the tournament" : "You are in the " + up.replace(/^The /, "").toLowerCase(), l: last ? "Second place" : "You are out", d: g.try + 1 < C.TRIES ? "A draw is played again" : "A coin decides it"}; }

function deskOf(o){
  var k = o.keep, env = o.env || root, rate = o.rate == null ? 1 : o.rate, subs = [], timers = [], over = false, look = null, busy = "", dropping = false, taste = {};
  var pool = k.s.pool, n = k.n, save = function(){ var st = C.stepOf(k.s); k.at = st.k === "done" ? null : st.round != null && k.s.tree ? C.roundName(n, st.round) : "The draft"; if(o.save && !over) o.save(k); }, tell = function(){ subs.slice().forEach(function(f){ f(); }); };
  var later = function(ms, f){ timers.push(env.setTimeout(function(){ if(!over) f(); }, Math.round(ms * rate))); };
  var roll = function(){ var r = RNG.next(k.rng); k.rng = r.rng; return r.v; }, between = function(b){ return b[0] + roll() * (b[1] - b[0]); };
  var put = function(m){ var r = C.reduce(k.s, m); if(r.error) return r.error.why; k.s = r.state; save(); return null; };
  var likes = function(i){ if(!taste[i]){ var t = DR.tasteOf(pool, RNG.make(k.seed + "|likes|" + i)).taste, home = (RATHE.filter(function(r){ return r[0] === k.names[i]; })[0] || [])[1]; pool.forEach(function(h){ if(home && home.test(o.cls ? o.cls(h) : "")) t[h] += HOME; }); taste[i] = t; } return taste[i]; };
  var think = function(i){ var a = C.act(k.s, i, o.table, k.rng, likes(i)); k.rng = a.rng; return a; };
  var seal = function(i, x){ var w = C.sealFor(k.s, i, x, o.rand); k.open[i] = w.open; return put(w.seal); };

  /* THE DRAFT: what the other chairs do now. One answer to a step, however often it is asked for */
  function next(){
    tell(); var st = C.stepOf(k.s), at = st.k + k.s.picks.length; if(at === busy) return; busy = at;
    if(st.k === "ban" || st.k === "choice") return C.waitingOn(k.s).forEach(function(i){ if(i !== ME) later(between(BREATH.seal), function(){ seal(i, think(i).x); next(); }); });
    if(/-open$/.test(st.k)) return later(BREATH.show, function(){ C.waitingOn(k.s).forEach(function(i){ put(k.open[i]); }); next(); });
    if(st.k !== "pick" || st.seat === ME) return;
    /* settled before it looks: its eyes tell what it weighed, never what you do meanwhile */
    var a = think(st.seat), ms = between(BREATH.pick), e = (a.eyes || []).slice(0, 1).concat(a.x[0]), one = ms / (e.length + 1);
    e.forEach(function(h, j){ later(one * (j + 1), function(){ look = h; tell(); }); });
    later(ms + one / 2, function(){ look = null; put(C.pickWord(k.s, st.seat, a.x)); next(); });
  }

  var lay = layer({env: env, state: function(){ return k.s; }, over: function(){ return over; }, deal: o.deal});
  /* its end is told. A draw is played again at once: nobody is at that table to press anything */
  function told(i, x){
    var g = C.bracket(k.s)[i]; if(!g || !g.live || x.rec.seed !== C.seedOf(k.s, i)) return null;
    put(C.endWord(k.s, i, "judge", x.over.winner == null ? null : g.seats[x.over.winner], {life: x.res.life, turn: Math.min(999, x.res.turn), how: howOf(x.over.how)}));
    return C.bracket(k.s)[i].live ? lay(i).then(function(y){ return told(i, y); }) : null;
  }
  var mine = function(g){ return g.seats.indexOf(ME) >= 0; };
  /* the round you stand in: whatever was played before it is known */
  var stand = function(){ return Math.max(k.upto || 0, C.bracket(k.s).filter(function(g){ return g.how != null && mine(g); }).length); };
  var live = function(){ return C.bracket(k.s).filter(function(g){ return g.live && !mine(g); }); }, due = function(){ var r = stand(); return live().filter(function(g){ return g.round < r || k.seen.indexOf(g.i) >= 0; }); };
  function drop(){
    if(dropping || over) return; var g = due()[0]; if(!g) return counted(); dropping = true;
    later(BREATH.fall, function(){ lay(g.i).then(function(x){ return over ? null : told(g.i, x); }).then(function(){ dropping = false; if(over) return; tell(); drop(); }); });
  }
  /* a tournament is counted once: when you are out of it, or have won it */
  function counted(){ if(k.counted || C.beaten(k.s, ME) == null && C.champion(k.s) !== ME) return; k.counted = true; save(); if(o.count) o.count(n, C.champion(k.s) === ME); tell(); }

  var desk = {
    me: ME, n: n, solo: true, state: function(){ return k.s; }, name: function(i){ return k.names[i]; }, eyes: function(){ return look; }, record: function(i){ return k.recs[i] || null; },
    sealed: function(){ var at = C.stepOf(k.s).k.split("-")[0], box = at === "ban" ? k.s.bans : at === "choice" ? k.s.choice : null; return box && box.c[ME] != null && k.open[ME] ? k.open[ME].x : undefined; },
    say: function(x){
      var st = C.stepOf(k.s).k, can = C.legal(k.s, ME), l = [].concat(x); if(over || !can.length || /-open$/.test(st) || !l.every(function(h){ return can.indexOf(h) >= 0; })) return "not now";
      var why = st === "pick" ? put(C.pickWord(k.s, ME, l)) : seal(ME, x); if(!why) next(); return why;
    },
    match: function(){
      var g = C.gameFor(k.s, ME); if(!g) return null; var a = g.seats.indexOf(ME);
      return {hero: g.heroes[a], foe: g.heroes[1 - a], seed: C.seedOf(k.s, g.i), urlFirst: g.seats[g.first] === ME ? 0 : 1, ctx: {kind: "cup", id: k.s.id, i: g.i, n: g.try, label: C.roundName(n, g.round),
        say: endSay(n, g)}};
    },
    finish: function(e){
      var g = e && e.id === k.s.id ? C.bracket(k.s)[e.i] : null, a = g ? g.seats.indexOf(ME) : -1; if(!g || !g.live || a < 0 || e.n !== g.try) return false;
      if(e.rec) k.recs[e.i] = e.rec; var life = [e.life[0] | 0, e.life[1] | 0];
      return !put(C.endWord(k.s, e.i, "judge", e.win === "w" ? ME : e.win === "l" ? g.seats[1 - a] : null, {life: a ? life.reverse() : life, turn: Math.min(999, e.turn | 0), how: howOf(e.how)}));
    },
    ahead: function(){ live().forEach(function(g){ lay(g.i); }); }, due: due,
    results: function(){ var g = live(); if(!g.length) return; k.upto = Math.max(k.upto || 0, g[0].round + 1); save(); tell(); drop(); },
    watch: function(i){
      var g = C.bracket(k.s)[i], me = mine(g), own = k.recs[i];
      if(me){ var a = g.seats.indexOf(ME), life = a ? g.life.slice().reverse() : g.life, end = {winner: g.win === ME ? 0 : 1, how: g.how}; return own ? Promise.resolve({rec: own, over: end, res: {turn: g.turn, life: life, over: end}, me: null, foe: g.heroes[1 - a]}) : Promise.resolve(null); }
      return lay(i).then(function(x){
        if(over) return null; var y = {rec: x.rec, over: x.over, res: x.res, me: g.heroes[0], foe: g.heroes[1]};
        if(!g.live) return g.how === "coin" || x.over.winner != null && g.seats[x.over.winner] === g.win ? y : null;   /* played before an update of the rules: it would end otherwise now */
        y.seen = function(){ if(k.seen.indexOf(i) < 0){ k.seen.push(i); if(o.save) o.save(k); } }; return y;
      });
    },
    on: function(f){ subs.push(f); return function(){ subs = subs.filter(function(x){ return x !== f; }); }; },
    wake: function(){ if(C.stepOf(k.s).k === "play" || C.stepOf(k.s).k === "done"){ drop(); } else next(); },
    dispose: function(){ over = true; subs = []; timers.forEach(function(t){ env.clearTimeout(t); }); }
  };
  return desk;
}
return {fresh: fresh, read: read, open: deskOf, layer: layer, howOf: howOf, endSay: endSay, RATHE: RATHE, BREATH: BREATH};
});
