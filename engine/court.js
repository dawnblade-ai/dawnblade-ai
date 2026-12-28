/* ============================================================
   engine/court.js — DawnCourt: THE JUDGE'S CLOCK (docs/MULTIPLAYER.md 2.5 to 2.8, step B4).

   A ranked game is played phone to phone. When one phone goes quiet, the other shows the server where the game stands and
   the server times the SILENCE, by its own clock and nothing else. This file is the pure half: what the two phones have
   shown, who owes the game something, and how long it has owed it. No network, no store, no signature (server/referee.js
   `opCall` checks those first), no `Date`: every call is handed the server's time.

   WHAT A PHONE SHOWS (`wordOf`; net.js `stand` makes it):
       {at, known, moves, step, call, left, turn}
         at      the game as this phone holds it: its own signed head {n, c, on, k, g} (engine/heads.js)
         known   the other phone's newest signed head it holds, or null
         moves   every move after `known`, up to `at`: what the other phone may be missing
         step    this phone's own next move when the other phone has not taken it: {id, action, s, d, g}, signed
         call    true: time the other phone from now. Without it the word only says where the game is
         left    only when the clock runs on this phone: whole seconds of its own time it says it still has
   THE COURT (kept in the table's row):
       {on, at, until, n, used, grace, granted, calls, last, posts, stands, parted}
         on      the seat that owes the game something, or null: nothing is timed
         n       the move the game stood at when that began
         used    ms of the judge's time each seat has spent; T.TOTAL of it loses the game

   WHAT STOPS THE CLOCK: a move past `n`, or a step of one's own. "I am here" does not. `left` buys time ONCE per position:
   the waiting phone's count of the seconds is only its own word, so a call may come while the other player is still inside
   their time. The called phone then says how much it has left (at most a whole rope with both candles, 15 minutes a game
   in all) and not one second of that is charged. Without this, five false calls would eat an honest player's two minutes.
   A PHONE THAT WANTS TO MOVE AND CANNOT, because the other one will not take it, shows its `step`: then the OTHER phone
   owes the answer. So cutting the line never costs the player whose line was cut.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(require("./lobby.js"));
  else root.DawnCourt = factory(root.DawnLobby);
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function(L){

const T = {
  TOTAL: 2 * 60 * 1000,            /* THE ONE NUMBER: a phone's silence, in the whole game. CEO default (question 1); the refereed table keeps 7:30 (RULING, user, 2026-11-15) */
  GRACE: 165 * 1000,               /* the most a phone may say it has left: the longest rope and two candles (clock.js T) */
  GRACE_ALL: 15 * 60 * 1000,       /* and in the whole game: a player's 15 minutes */
  GAP: 40 * 1000,                  /* two calls by one seat stand this far apart: no honest wait is shorter than 42 s */
  CALLS: 5, GAP_LATE: 10 * 60 * 1000   /* after five, ten minutes apart: the server's work stays small, and a phone that has stalled five times still cannot stall for ever */
};
const MOVES_MAX = 400, TEXT_MAX = 32768;
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const hex = v => typeof v === "string" && /^[0-9a-f]{0,128}$/.test(v);
const sig = v => typeof v === "string" && v.length > 0 && v.length <= 128;
const seatOr = v => v === 0 || v === 1 || v === null;

const fresh = () => ({on: null, at: 0, until: 0, n: 0, used: [0, 0], grace: [0, 0], granted: [-1, -1], calls: [0, 0], last: [0, 0], posts: [null, null], stands: null, parted: false});
const courtOf = c => c && typeof c === "object" && Array.isArray(c.posts) ? {...fresh(), ...c} : fresh();

/* a head from the wire, its own fields and no others, or null */
function headFrom(h){
  if(!h || typeof h !== "object" || !int(h.n, 0, 20000) || !hex(h.c) || !seatOr(h.on) || !sig(h.g)) return null;
  if(!Array.isArray(h.k) || h.k.length !== 2 || !h.k.every(x => Array.isArray(x) && x.length === 4 && (x[0] === null || int(x[0], 0, 1e6)) && x.slice(1).every(y => int(y, 0, 1e6)))) return null;
  return {n: h.n, c: h.c, on: h.on, k: h.k.map(x => x.slice()), g: h.g};
}
/* what a phone showed, or null when it is malformed: the moves must lead from `known` to `at`, link by link */
function wordOf(q){
  const at = headFrom(q.at), known = q.known == null ? null : headFrom(q.known);
  if(!at || (q.known != null && !known)) return null;
  const from = known ? known.n : 0, ms = q.moves;
  if(!Array.isArray(ms) || ms.length > MOVES_MAX || at.n - from !== ms.length) return null;
  const hs = [];
  for(let i = 0; i < ms.length; i++){
    const m = ms[i];
    if(!m || m.seq !== from + i + 1 || !(m.seat === 0 || m.seat === 1) || !m.action || typeof m.action !== "object" || typeof m.h !== "string" || m.h.length > 128) return null;
    hs.push(m.h);
  }
  let step = null;
  if(q.step != null){
    const s = q.step;
    if(typeof s !== "object" || !int(s.id, 1, 1e6) || !s.action || typeof s.action !== "object" || !sig(s.g) || !(s.s == null || int(s.s, 0, 86400)) || !(s.d == null || s.d === 0 || s.d === 1)) return null;
    step = {id: s.id, action: s.action, s: s.s || 0, d: s.d || 0, g: s.g};
  }
  const text = JSON.stringify({moves: ms, step});       /* kept as text: a store that reorders keys must not touch a move */
  if(text.length > TEXT_MAX) return null;
  const p = {at, known, hs, stepped: !!step, text, left: int(q.left, 0, 86400) ? q.left : 0, turn: int(q.turn, 0, 100000) ? q.turn : 0, call: q.call === true};
  return chainAt(p, at.n) === at.c ? p : null;
}
/* the chain this phone's word comes to at move n; undefined where it does not reach */
function chainAt(p, n){
  const from = p.known ? p.known.n : 0;
  if(n < from || n > p.at.n) return undefined;
  let c = p.known ? p.known.c : "";
  for(let i = 0; i < n - from; i++) c = L.chainStep(c, p.hs[i]);
  return c;
}
/* the two phones cannot both be right: they part at a move both of them name */
function parts(a, b){
  const [x, y] = a.at.n <= b.at.n ? [a, b] : [b, a], c = chainAt(y, x.at.n);
  return (c !== undefined && c !== x.at.c) || (x.at.n === y.at.n && x.at.on !== y.at.on);
}
/* who owes the game something: the seat it waits on, or, once that seat has shown its step, the other */
function owes(c){
  const [a, b] = c.posts, top = !a ? b : !b ? a : b.at.n > a.at.n ? b : a;
  if(!top || top.at.on === null) return null;
  const p = c.posts[top.at.on];
  return p && p.at.n === top.at.n && p.stepped ? 1 - top.at.on : top.at.on;
}
const running = (c, now) => c.on === null ? 0 : Math.max(0, now - Math.max(c.at, c.until));
const leftOf = (c, now, t) => c.on === null ? null : Math.max(0, t.TOTAL - c.used[c.on] - running(c, now));
/* its time is gone: the game is lost, whoever asks first */
const ranOut = (c, now, t) => c.on !== null && leftOf(c, now, t) <= 0;

/* one phone's word, its signatures already checked. -> {court} | {refused}; `early`: the ms until this seat may call again */
function takeWord(c0, seat, p, now, t){
  const foe = 1 - seat, c = {...c0, used: c0.used.slice(), grace: c0.grace.slice(), granted: c0.granted.slice(), calls: c0.calls.slice(), last: c0.last.slice(), posts: c0.posts.slice()};
  const mine = c.posts[seat], his = c.posts[foe];
  /* a phone does not take back what it signed */
  if(mine && (p.at.n < mine.at.n || (p.at.n === mine.at.n && p.at.c !== mine.at.c))) return {refused: "behind"};
  if(c.stands){ const x = chainAt(p, c.stands.n); if(p.at.n < c.stands.n || (x !== undefined && x !== c.stands.c)) return {refused: "off-ruling"}; }
  c.posts[seat] = p;
  /* only a replay can say which of the two is false (referee.js `leanClaim`): until then nothing is timed */
  if(his && parts(p, his)) return {court: {...c, parted: true, on: null}};
  if(c.on === seat){
    if(p.at.n > c.n || (p.at.n === c.n && p.stepped && p.at.on === seat)){ c.used[seat] += running(c, now); c.on = null; }
    else if(p.left > 0 && c.granted[seat] !== c.n){
      const g = Math.max(0, Math.min(p.left * 1000, t.GRACE, t.GRACE_ALL - c.grace[seat]));
      c.until = now + g; c.grace[seat] += g; c.granted[seat] = c.n;
    }
  }
  /* the CALLER says the game went on: its word against itself, so nothing is charged */
  if(c.on === foe && p.at.n > c.n) c.on = null;
  if(p.call && c.on === null && owes(c) === foe && !(his && his.at.n > p.at.n)){
    const gap = c.calls[seat] < t.CALLS ? t.GAP : t.GAP_LATE, wait = c.calls[seat] ? gap - (now - c.last[seat]) : 0;
    if(wait > 0) return {court: c, early: wait};
    c.on = foe; c.at = now; c.until = 0; c.n = p.at.n; c.calls[seat]++; c.last[seat] = now;
  }
  return {court: c};
}
/* the server has replayed both phones' games (referee.js `verdict`): play goes on from here, and only from here */
const standAt = (c0, at) => { const c = courtOf(c0); return {...c, on: null, at: 0, until: 0, n: at.n, posts: [null, null], granted: [-1, -1], stands: at, parted: false}; };

/* what one seat is told. The other phone's word goes along when it holds something this seat has not shown it has. */
function courtSays(c, seat, now, t, have){
  const his = c.posts[1 - seat], mine = c.posts[seat], at = Math.max(have | 0, mine ? mine.at.n : 0);
  const news = his && (his.at.n > at || (his.at.n === at && his.stepped));
  return {court: {on: c.on, n: c.n, left: leftOf(c, now, t), grace: c.on === null ? 0 : Math.max(0, c.until - now)}, ...(c.parted ? {parted: true} : {}), ...(c.stands ? {stands: c.stands} : {}),
    ...(news ? {foe: {at: his.at, ...JSON.parse(his.text)}} : {})};
}
const turnsSeen = c => Math.max(0, ...c.posts.map(p => p ? p.turn : 0));
return {T, courtOf, wordOf, headFrom, owes, takeWord, running, leftOf, ranOut, standAt, courtSays, turnsSeen};
});
