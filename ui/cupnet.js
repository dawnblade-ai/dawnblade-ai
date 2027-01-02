/* ============================================================
   ui/cupnet.js — DawnUICupNet: A TOURNAMENT WITH FRIENDS, THIS PHONE'S HALF OF IT (B11, docs/MULTIPLAYER.md 4.5; the room itself: server/cuproom.js). On demand (ui/lazy.js, group "cup").

     enter({how: "open" | "sit", n | cup, name, env, transport?}) -> Promise rec     a chair in a room, kept on this phone. Rejects with `.why`: no-cup | begun | full | few | unavailable
           {how: "enter", identity, env}        the ranked one that gathers (v9.94; server/cuproom.js "THE RANKED ONE"): whoever is signed in has a chair; also rejects with ranked-name
     kept(env, now?, ranked?) -> rec | null · forget(env, ranked?)      THE CHAIR, one of each kind (the ranked one's under "….ranked"), "dawnblade.cup.room": {cup, seat, key, claim, n, name, at, recs, end}. It holds a key: never in a backup, a report or a log
     tableOf(rec, table) -> {code, key}         from the tag only two chairs were told: the friends' table both of them make by themselves
     say(env, w) -> Promise                     one word from outside the page (the end of a game, "my end of the line stands")
     ended(env, e)                              the end of a game: kept until the room has heard it, said at once
     open({rec, env, rate, transport?, save?}) -> desk      what the board and the bracket ask (ui/cup.js), answered as ui/cupdesk.js does for a table alone, and more:
       room()     the room as it is now, or null while nobody has answered        lost() · gone()      no answer just now; the room or the chair is no more
       start() · leave() · here(at) · claim() · rule(i, win)                       the words of server/cuproom.js
       left()     ms this step has still, or null         mark(x)                  what lies marked: said when the time is up
       match()    as there, and against a person also {who, table, near: [mine, theirs], wait: ms | null}

   A WORD IS SHOWN AT ONCE and said until it is heard: the room answers every word again, so a lost answer costs nothing. THE ROOM IS ALWAYS RIGHT: what it answers replaces what stood here.
   Computers pick on the server in one go; here each pick is seen by itself. The tables of two computers are played by every phone alike (engine/cup.js `seedOf`); one whose own game is over says how they ended.

   THE RANKED ONE has no computers, no word of how a game ended and nobody who leads. The desk says more: `ranked`; until it begins wait() (ms until everybody is asked), ready() ({till, yes, me}: everybody is asked)
   and imHere() (my answer); and judged(): my game is over on this phone and the judge has not said so yet. `aside()`: this page lets go of the desk, another holds it (the bell behind a practice game).
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root, require("../engine/cup.js"), require("./cupdesk.js"), require("../engine/rng.js"), require("../engine/sha256.js"), require("../engine/pub.js"));
  else root.DawnUICupNet = factory(root, root.DawnCup, root.DawnUICupDesk, root.DawnRNG, root.DawnSHA, root.DawnPub);
})(typeof self !== "undefined" ? self : this, function(root, C, DK, RNG, SHA, PB){

var KEY = "dawnblade.cup.room", RK = KEY + ".ranked", V = 1, AGE = 48 * 3600 * 1000, CODE_RE = /^[A-Z0-9]{4,12}$/;
/* ms (**CEO**): a computer's pick is seen; the room is asked again when nothing was heard; a word that was not heard is said again; how long after the time is up the room is asked what became of it */
var STEP = 1100, BEAT = 20000, AGAIN = 2000, PAST = 4300, WAITS = 12000, JUDGE = 2500;
var LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ";

/* ---- the chair on this phone ---- */
var slot = function(env){ try { return (env || root).localStorage; } catch(e){ return null; } };
function kept(env, now, rk){
  try { var x = JSON.parse(slot(env).getItem(rk ? RK : KEY) || "null"); return x && x.v === V && CODE_RE.test(x.cup || "") && C.SIZES.indexOf(x.n) >= 0 && x.seat >= 0 && x.seat < x.n && typeof x.key === "string" && (now || Date.now()) - x.made < AGE ? x : null; } catch(e){ return null; }
}
var write = function(env, x){ try { slot(env).setItem(x.ranked ? RK : KEY, JSON.stringify(x)); } catch(e){} };
function forget(env, rk){ try { slot(env).removeItem(rk ? RK : KEY); } catch(e){} }
/* one thing of it changes: whatever else was written meanwhile stays */
function change(env, cup, f){ [false, true].forEach(function(rk){ var x = kept(env, null, rk); if(!x || x.cup !== cup) return; f(x); write(env, x); }); }
var wire = function(env, t){ if(t) return t; var ST = env.DawnServerTable; return ST.defaultTransport(env.SERVER_TABLE, env); };
var bad = function(why){ var e = new Error(why); e.why = why; return e; };
function ask(T, q){ return T.post(Object.assign({op: "cup", v: V}, q), {timeoutMs: WAITS}).then(function(a){ if(!a || typeof a.ok !== "boolean") throw bad("unavailable"); return a; }, function(){ throw bad("unavailable"); }); }
var nap = function(env, ms){ return new Promise(function(r){ env.setTimeout(r, ms); }); };

function enter(o){
  var env = o.env || root, T = wire(env, o.transport), name = PB.plainName(o.name), claim = o.claim || SHA.nonce(o.rand).slice(0, 32), tries = 0, rk = o.how === "enter"; if(!name && !rk) return Promise.reject(bad("name"));
  var q = rk ? {do: "enter", claim: claim} : o.how === "open" ? {do: "open", n: o.n, name: name, claim: claim} : {do: "sit", cup: o.cup, name: name, claim: claim};
  /* who sits down is the sign-in's to say */
  var as = function(){ return rk ? Promise.resolve().then(function(){ return o.identity.token(); }).then(function(t){ if(!t) throw bad("unavailable"); q.identity = {token: t}; }, function(){ throw bad("unavailable"); }) : Promise.resolve(); };
  var go = function(){ return as().then(function(){ return ask(T, q); }).then(function(a){
    if(a.ok && CODE_RE.test(a.cup || "") && typeof a.key === "string"){ var x = {v: V, cup: a.cup, seat: a.seat, key: a.key, claim: claim, n: a.room.n, name: rk ? (a.room.chairs[a.seat] || {}).name || "" : name, ranked: rk || undefined, at: "The chairs", recs: {}, end: null, made: Date.now()}; write(env, x); return x; }
    throw bad(a.refused || "unavailable");
  }).catch(function(e){ if((e.why === "unavailable" || e.why === "conflict") && ++tries < 3) return nap(env, 900 * tries).then(go); throw e; }); };
  return go();
}
var chair = function(x){ return {cup: x.cup, seat: x.seat, key: x.key}; };
function speak(env, w, t){ var x = kept(env); return x ? ask(wire(env || root, t), Object.assign({do: "say", w: w}, chair(x))) : Promise.reject(bad("no-cup")); }
var endSaid = function(e){ var w = {k: "end", i: e.i, n: e.n, win: e.win, turn: e.turn, how: e.how}; if(e.life) w.life = e.life; return w; };
/* e: {i, n, win: seat | null, turn, how, life: [a, b] in the bracket's order} */
function ended(env, e, t){ var x = kept(env); if(!x) return Promise.resolve(false); change(env, x.cup, function(y){ y.end = e; }); return heard(env, x.cup, e, t); }
function heard(env, cup, e, t){ return speak(env, endSaid(e), t).then(function(a){ if(a.ok || a.refused === "word" || a.refused === "bad-request") change(env, cup, function(y){ if(y.end && y.end.i === e.i && y.end.n === e.n) y.end = null; }); return a.ok; }, function(){ return false; }); }

/* the host is playing, and has not gone (server/cuproom.js `leads`) */
function beat(env, t){ var x = kept(env); return x ? ask(wire(env || root, t), Object.assign({do: "look"}, chair(x))).catch(function(){}) : Promise.resolve(); }
/* THE TABLE OF TWO: a code as any friends' table has (in letters engine/room.js takes: it drops an L), and the key of its second line. Nobody else was told the tag */
function tableOf(cup, t){
  var h = SHA.sha256("cup-code|" + cup + "|" + t.tag), code = ""; for(var i = 0; i < 4; i++) code += LETTERS[parseInt(h.slice(i * 4, i * 4 + 4), 16) % LETTERS.length];
  return {code: code, key: SHA.sha256("cup-line|" + cup + "|" + t.tag).slice(0, 32)};
}

function deskOf(o){
  var rec = o.rec, env = o.env || root, T = wire(env, o.transport), me = rec.seat, n = rec.n, id = "cup-" + rec.cup, rate = o.rate == null ? 1 : o.rate, SHUT = "0".repeat(64);
  var ver = -1, room = null, mine = {}, till = null, waitTill = null, seen = 0, said = null, out = null, lost = false, gone = null, marked = undefined, over = false, subs = [], timers = {}, off = null, looking = false, again = false, rolling = false, telling = {}, waitAt = null, readyAt = null, free = false, clockNow = env.now || Date.now;
  var tell = function(){ subs.slice().forEach(function(f){ f(); }); };
  var later = function(k, ms, f){ env.clearTimeout(timers[k]); timers[k] = env.setTimeout(function(){ delete timers[k]; if(!over) f(); }, ms); };
  var stop = function(k){ env.clearTimeout(timers[k]); delete timers[k]; };
  var bots = RNG.shuffle(RNG.make("rathe|" + rec.cup), DK.RATHE.map(function(r){ return r[0]; })).arr;
  var bot = function(i){ var c = room && room.chairs[i]; return !!c && c.bot; }, person = function(i){ var c = room && room.chairs[i]; return !!c && !c.bot; };
  var name = function(i){ var c = room && room.chairs[i]; if(!c) return ""; if(!c.bot) return PB.plainName(c.name) || "A player"; var k = 0; for(var j = 0; j < i; j++) if(bot(j)) k++; return bots[k % bots.length]; };
  var blank = function(){ return new Array(n).fill(null); };

  /* what is on the screen: the room's own state, the computers' picks one after another, and a word of mine that nobody has answered yet */
  function state(){
    var s = room && room.state; if(!s) return null;
    if(seen < s.picks.length) s = Object.assign({}, s, {picks: s.picks.slice(0, seen), choice: {c: blank(), o: blank()}, tree: null, salt: null, games: s.games.map(function(){ return {n: 0, says: [], win: null, how: null}; })});
    if(said && C.stepOf(s).k === said.k){ var key = said.k === "ban" ? "bans" : "choice", c = s[key].c.slice(); if(c[me] == null){ c[me] = SHUT; s = Object.assign({}, s); s[key] = {c: c, o: s[key].o}; } }
    return s;
  }
  var step = function(s){ var st = C.stepOf(s); return st.k + (st.k === "pick" ? s.picks.length : st.k === "play" ? st.round : ""); };
  var label = function(){ var s = state(), st = s && C.stepOf(s), at = !s ? "The chairs" : st.k === "done" ? null : st.k === "play" ? C.roundName(n, st.round) : "The draft"; if(at !== rec.at){ rec.at = at; change(env, rec.cup, function(x){ x.at = at; }); } };

  function roll(){
    var s = room && room.state; if(rolling || !s) return;
    while(seen < s.picks.length && !bot(s.picks[seen].seat)) seen++;
    if(seen >= s.picks.length) return; rolling = true; later("roll", STEP * rate, function(){ rolling = false; seen++; roll(); label(); tell(); });
  }
  /* a: an answer, or a push (which has no `mine`). The newest one stands; `force`: this one does, whatever I had put on top of it */
  function take(a, force){
    if(!a || !a.room || a.ver < ver || (a.ver === ver && !a.mine && !force)) return; var first = !room, was = room && room.state ? step(room.state) : "";
    room = a.room; ver = a.ver; if(a.mine) mine = a.mine; var s = room.state, now = clockNow();
    waitAt = room.wait == null ? null : now + room.wait; readyAt = room.ready ? now + room.ready.left : null; if(!room.ready && mine.ready != null) mine = Object.assign({}, mine, {ready: undefined});
    till = room.left == null ? null : now + room.left; waitTill = mine.table && mine.table.wait != null ? now + mine.table.wait : null;
    if(first || (s && seen > s.picks.length)) seen = s ? s.picks.length : 0; if(s && step(s) !== was){ marked = undefined; if(said && C.stepOf(s).k.split("-")[0] !== said.k) said = null; }
    roll(); clock(); label(); tell(); quiet();
    /* what only my chair is told: where I play, and how long I have waited there */
    var g = s && s.tree ? C.gameFor(s, me) : null;
    if(!a.mine && g && g.seats.every(person)){ var near = JSON.stringify(room.near && room.near[g.i] || 0); if(!mine.table || mine.table.i !== g.i || mine.table.n !== g.try || near !== take.near) look(); take.near = near; }
  }
  function clock(){
    stop("up"); stop("past"); stop("judge"); if(judged()) later("judge", JUDGE, look);
    var end = readyAt != null ? readyAt : waitAt; if(end != null) return later("past", Math.max(0, end - clockNow()) + (readyAt != null ? PAST : 300) + me * 250, look);
    if(till == null) return; var ms = till - clockNow();
    later("up", Math.max(0, ms), function(){ var s = state(); if(s && marked !== undefined && marked !== null && C.legal(s, me).length) desk.say(marked.x); });
    later("past", Math.max(0, ms) + PAST + me * 250, look);
  }
  /* my game is over on this phone; how it ended is the judge's to say, and the room asks the judge whenever it is looked at */
  function judged(){ var s = rec.ranked && room && room.state, g = s && s.tree ? C.gameFor(s, me) : null, x = g && (kept(env, null, true) || {}).over; return !!x && x.i === g.i && x.n === g.try; }
  function fail(e){ if(e && (e.why === "no-cup" || e.why === "auth")){ gone = e.why; stop("beat"); } else lost = true; tell(); }
  function look(){
    if(over || gone) return; if(looking){ again = true; return; } looking = true;
    ask(T, Object.assign({do: "look"}, chair(rec))).then(function(a){ looking = false; if(over) return; if(!a.ok) return fail(bad(a.refused)); lost = false; take(a); if(again){ again = false; look(); } }, function(e){ looking = false; again = false; if(over) return; fail(e); later("retry", AGAIN, look); });
    later("beat", BEAT, look);
  }
  /* one word at a time, until it is heard */
  function send(w, more){
    var q = Object.assign({do: "say", w: w}, chair(rec), more || {}); out = q;
    return ask(T, q).then(function(a){ if(out === q) out = null; if(over) return a; lost = false; if(a.ok) take(a, true); else { said = null; if(a.refused === "no-cup" || a.refused === "auth") fail(bad(a.refused)); else { ver = -1; look(); } } return a; },
      function(e){ if(over || out !== q) throw e; lost = true; tell(); return nap(env, AGAIN).then(function(){ if(over || out !== q) throw e; return send(w, more); }); });
  }

  /* THE TABLES OF TWO COMPUTERS: whoever has no game of their own left in this round says how they ended */
  var lay = DK.layer({env: env, state: function(){ return room.state; }, over: function(){ return over; }, deal: o.deal});
  var alone = function(){ var s = state(); return s && s.tree ? C.bracket(s).filter(function(g){ return g.live && g.seats.every(bot); }) : []; };
  function quiet(){
    var s = state(); if(!s || !s.tree || C.gameFor(s, me)) return;
    alone().forEach(function(g){ var k = g.i + "/" + g.try; if(telling[k]) return; telling[k] = true;
      lay(g.i).then(function(x){ if(over) return; later("tell" + k, (900 + me * 700) * rate, function(){ var now = C.bracket(room.state)[g.i]; if(!now.live || now.try !== g.try) return;
        ask(T, Object.assign({do: "say", w: endSaid({i: g.i, n: g.try, win: x.over.winner == null ? null : g.seats[x.over.winner], life: x.res.life, turn: Math.min(999, x.res.turn), how: DK.howOf(x.over.how)})}, chair(rec))).then(function(a){ if(over) return; if(a.ok) take(a); else look(); }, function(){ delete telling[k]; }); }); }); });
  }
  var awake = function(){ if(!env.document || !env.document.hidden) look(); };

  var desk = {
    me: me, n: n, solo: false, code: rec.cup, state: state, name: name, eyes: function(){ return null; }, room: function(){ return room; }, person: person, host: function(){ return !!room && room.host === me; }, leads: function(){ return !!mine.lead; },
    lost: function(){ return lost; }, gone: function(){ return gone; },
    ranked: !!rec.ranked, rating: function(i){ var c = room && room.chairs[i]; return c && c.rating; }, bye: function(i){ var s = room && room.state; return !!s && s.out[i] === "bye"; }, judged: judged,
    wait: function(){ return waitAt == null ? null : Math.max(0, waitAt - clockNow()); }, ready: function(){ return room && room.ready ? {till: readyAt, left: Math.max(0, readyAt - clockNow()), yes: room.ready.yes, me: !!mine.ready} : null; },
    imHere: function(){ mine = Object.assign({}, mine, {ready: true}); tell(); return send({k: "ready"}).catch(function(){}); }, aside: function(){ free = true; },
    record: function(i){ return (rec.recs || {})[i] || null; }, watches: function(i){ var g = C.bracket(state())[i]; return g.seats.indexOf(me) >= 0 ? !!desk.record(i) : g.seats.every(bot); },
    left: function(){ var s = state(); return till == null || !s || seen < room.state.picks.length || ["ban", "pick", "choice"].indexOf(C.stepOf(s).k) < 0 ? null : Math.max(0, Math.min(room.secs * 1000, till - clockNow())); },
    secs: function(){ return room ? room.secs : 0; }, mark: function(x){ marked = x === undefined ? undefined : {x: x}; },
    sealed: function(){ var s = state(), at = s && C.stepOf(s).k.split("-")[0]; if(said && said.k === at) return said.x; var w = at === "ban" || at === "choice" ? mine[at] || (s[at === "ban" ? "bans" : "choice"].o[me]) : null; return w ? w.x : undefined; },
    say: function(x){
      var s = state(); if(!s || over) return "not now"; var st = C.stepOf(s), can = C.legal(s, me), l = [].concat(x); if(!can.length || /-open$/.test(st.k) || !l.every(function(h){ return can.indexOf(h) >= 0; })) return "not now"; marked = undefined;
      if(st.k === "pick"){ var r = C.reduce(room.state, C.pickWord(room.state, me, l)); if(r.error) return r.error.why; send({k: "pick", n: room.state.picks.length, x: l}).catch(function(){}); room = Object.assign({}, room, {state: r.state}); seen++; }
      else { said = {k: st.k, x: x}; send({k: st.k, x: x}).catch(function(){}); }
      tell(); return null;
    },
    match: function(){
      var s = state(), g = s && s.tree ? C.gameFor(s, me) : null; if(!g) return null; var a = g.seats.indexOf(me), foe = g.seats[1 - a], t = mine.table && mine.table.i === g.i && mine.table.n === g.try ? mine.table : null, near = room.near && room.near[g.i] || [0, 0];
      var m = {hero: g.heroes[a], foe: g.heroes[1 - a], seed: C.seedOf(s, g.i), urlFirst: g.seats[g.first] === me ? 0 : 1, ctx: {kind: "cup", room: rec.cup, ranked: rec.ranked, id: s.id, i: g.i, n: g.try, seat: me, foe: foe, a: a, lead: !!room && room.host === me, label: C.roundName(n, g.round), say: DK.endSay(n, g)}};
      return person(foe) ? Object.assign(m, {who: name(foe), table: t, near: [near[a], near[1 - a]], wait: waitTill == null || near[1 - a] ? null : Math.max(0, waitTill - clockNow())}) : m;
    },
    start: function(){ return ask(T, Object.assign({do: "start"}, chair(rec))).then(function(a){ if(over) return; if(a.ok) take(a); else look(); }, fail); },
    leave: function(){ over = true; var w = send0({k: "out"}); forget(env, rec.ranked); desk.dispose(); return w; },
    here: function(at){ var m = desk.match(); return m && m.who ? ask(T, Object.assign({do: "say", w: {k: "here", i: m.ctx.i, n: m.ctx.n, at: at}}, chair(rec))).then(function(a){ if(!over && a.ok) take(a); return a.ok; }, function(){ return false; }) : Promise.resolve(false); },
    claim: function(){ var m = desk.match(); return m ? send({k: "claim", i: m.ctx.i, n: m.ctx.n}) : Promise.resolve(null); },
    rule: function(i, win){ var g = C.bracket(state())[i]; return send({k: "rule", i: i, n: g.try, win: win, how: "forfeit"}); },
    /* the end of a game this phone kept because the room had not heard it, and the record of one against a computer */
    finish: function(){ if(rec.ranked) return; var e = (kept(env) || {}).end; if(e) heard(env, rec.cup, e, T).then(function(){ if(!over) look(); }); },
    ahead: function(){ alone().forEach(function(g){ lay(g.i); }); }, due: function(){ return []; }, results: function(){},
    watch: function(i){
      var g = C.bracket(state())[i], own = desk.record(i), a = g.seats.indexOf(me), life = a > 0 && g.life ? g.life.slice().reverse() : g.life;
      if(a >= 0){ var end = {winner: g.win === me ? 0 : 1, how: g.how}; return Promise.resolve(own ? {rec: own, over: end, res: {turn: g.turn, life: life, over: end}, me: null, foe: g.heroes[1 - a]} : null); }
      if(!g.seats.every(bot)) return Promise.resolve(null);
      return lay(i).then(function(x){ return over || (!g.live && g.how !== "coin" && !(x.over.winner != null && g.seats[x.over.winner] === g.win)) ? null : {rec: x.rec, over: x.over, res: x.res, me: g.heroes[0], foe: g.heroes[1]}; });
    },
    on: function(f){ subs.push(f); return function(){ subs = subs.filter(function(x){ return x !== f; }); }; },
    wake: function(){
      if(off) return; var un = T.subscribe(SHA.seatTopic(id, me, rec.key), function(p){ if(over || !p || !Array.isArray(p.frames) || !Number.isInteger(p.ver) || SHA.frameMac(rec.key, id, me, p.ver, p.frames) !== p.mac) return; var f = p.frames[0]; if(f && f.ch === "cup"){ lost = false; take({ver: p.ver, room: f.m}); } }, function(st){ if(st === "joined") look(); });
      if(env.document && env.document.addEventListener) env.document.addEventListener("visibilitychange", awake);
      off = function(){ try { un(); } catch(e){} if(env.document && env.document.removeEventListener) env.document.removeEventListener("visibilitychange", awake); }; desk.finish(); look();
    },
    /* the page that showed it is gone; `aside` has said that somebody else holds it on */
    drop: function(){ if(free) free = false; else desk.dispose(); },
    dispose: function(){ over = true; subs = []; Object.keys(timers).forEach(stop); if(off){ off(); off = null; } }
  };
  var send0 = function(w){ return ask(T, Object.assign({do: "say", w: w}, chair(rec))).then(function(a){ return a.ok; }, function(){ return false; }); };
  return desk;
}
return {enter: enter, kept: kept, forget: forget, change: change, tableOf: tableOf, say: speak, ended: ended, beat: beat, open: deskOf, KEY: KEY, TIMES: {STEP: STEP, BEAT: BEAT, AGAIN: AGAIN, PAST: PAST}};
});
