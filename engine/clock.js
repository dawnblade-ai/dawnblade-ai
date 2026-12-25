/* ============================================================
   engine/clock.js — DawnClock: THE RULES OF TIME (docs/MULTIPLAYER.md 2.1 to 2.5, step B1).

   Pure. No timers, no Date, no storage: a caller measures, this file only counts. The clock is a plain object that
   lives BESIDE the game state, never inside it, and every phone gets the same one by folding the same log.

       openClock(state, {match, rope, cup}) -> clock
       step(clock, entry, after)        -> clock     entry = [seat, action, seconds?, isDefault?]; `after` = the state it made
       playEntry(state, clock, entry)       -> {state, clock, error}     the reducer and the clock together, LAST LIGHT included
       foldLog(state, log, opts)           -> {state, clock, error, at}
       allow(state)                     -> "turn" | "block" | "other" | null
       seconds(clock, ms)               -> whole seconds to write on the next entry, `ms` after the DECISION began
       look(clock, ms)                  -> what a screen shows now
       burn(clock, ms)                  -> null | "candle" | "default" | "lost"     what the time so far has come to
       playDefault(state, clock, secs)  -> {state, clock, log}      the default, played until the game has moved on

   A DECISION, NOT A TAP, OWNS THE ROPE. Choosing a card to pitch, taking it back, adding a blocker, opening a payment
   and cancelling it: none of these moves the game, so none of them brings a fresh rope or fresh free seconds (a finger
   tapping every 1.9 s would otherwise never pay for its time). `seconds` counts from the start of the decision for the
   same reason: rounding is done once, not once a tap. A payment may be opened with one second left, so opening the first
   one in a decision leaves at least the ordinary 30 s.

   PUBLIC FACTS ONLY. The other player sees the rope, so an allowance that knew the hand would tell it (RULING, user,
   2026-11-15, judge.js `moves`). `allow` reads who the game waits on, the phase, the step, the chain, the stack and the
   attack's target, and is drilled equal from both seats' views (test/clock.test.js).
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(require("./judge.js"), require("./priority.js"), require("./game.js"));
  else root.DawnClock = factory(root.DawnJudge, root.DawnPriority, root.DawnGame);
})(typeof self !== "undefined" ? self : this, function(J, P, GM){

/* EVERY NUMBER OF TIME, IN SECONDS (docs/MULTIPLAYER.md; the user may overrule any of them, question 5) */
const T = {
  FREE: 2,                                  /* of every decision: the hold, the wire, reading what just happened */
  ROPE: {turn: 75, block: 45, other: 30},
  SHOW: 15,                                 /* the rope is drawn for its last 15 s */
  CANDLE: 45, CANDLES: 2,
  CANDLE_TURNS: 3,                          /* own turns with none lit until one comes back */
  DEFAULTS: 3,                              /* the third default in one game loses it */
  MATCH: 15 * 60,                           /* RULING (user, 2026-12-03): 15 minutes each, counted only on your own decisions */
  LIGHT: 30, LIGHT_ROPE: 15                 /* both under 30 s: LAST LIGHT, every decision 15 s */
};

function allow(g){
  const seat = J.waitingOn(g);
  if(seat == null) return null;
  if(g.pending || g.prompt || g.phase !== "action") return "other";
  if(g.step === "layer" && !g.chainOpen && !(g.stack || []).length && seat === g.turnPlayer) return "turn";
  if(g.step === "defend" && seat === P.defendingPlayer(g) && GM.targetCanBeDefended(g.pend && g.pend.target)) return "block";
  return "other";
}

/* taps that leave the same decision open */
const SAME = ["paySel", "payCancel", "defend", "promptSel", "promptChoose", "promptDecline", "promptTakeBack", "promptMove"];
/* questions asked before anything is paid: the way back (`payCancel`) is still open, so the play has not happened yet */
const UNPAID = ["pay", "split", "xval", "discost", "soulcost", "boardcost", "abtarget"];
const goesOn = (a, after) => SAME.indexOf(a.t) >= 0 ||
  !!(after.pending && UNPAID.indexOf(after.pending.kind) >= 0 && a.t !== "payConfirm");

function open(c, g){
  const seat = J.waitingOn(g);
  if(seat == null) return {...c, now: null};
  const kind = allow(g), id = c.n + 1;
  return {...c, n: id, now: {id, seat, kind, spent: 0, left: c.light ? T.LIGHT_ROPE : T.ROPE[kind],
    candle: false, more: false, played: false, light: c.light}};
}
function openClock(g, o){
  o = o || {};
  const seat = () => ({left: o.match ? T.MATCH : null, candles: T.CANDLES, clean: 0, defaults: 0, used: 0});
  return open({v: 1, n: 0, rope: o.rope !== false, match: !!o.match, cup: !!o.cup, light: false,
    turn: g.turn, turnPlayer: g.turnPlayer, seats: [seat(), seat()], now: null}, g);
}

const withSeat = (c, i, o) => ({...c, seats: c.seats.map((s, k) => k === i ? {...s, ...o} : s)});

/* `secs` whole seconds pass on the open decision. A candle lights by itself the moment the rope is gone. Nothing past
   the last candle is charged, whatever the entry says, so an entry cannot cost more than the rope and the candles. The
   result is the same however the seconds are split into entries (drilled). */
function spend(c, secs){
  let n = c.now;
  secs = Number.isInteger(secs) && secs > 0 ? secs : 0;
  if(!n || !secs) return c;
  const me = {...c.seats[n.seat]}, foe = c.seats[1 - n.seat];
  if(c.match && !c.light && foe.left >= T.LIGHT) secs = Math.min(secs, me.left);
  n = {...n};
  let burnt = c.rope ? 0 : secs, togo = c.rope ? secs : 0;
  while(togo > 0 && n.left > 0){
    const d = Math.min(togo, n.left);
    n.left -= d; togo -= d; burnt += d;
    if(n.left === 0 && me.candles > 0 && !n.light){ me.candles--; me.clean = n.seat === c.turnPlayer ? -1 : 0;   /* the turn it was lit in is not one of the three */
      n.left = T.CANDLE; n.candle = true; }
  }
  n.spent += burnt; me.used += burnt;
  let light = c.light;
  if(c.match && !light){
    /* BOTH UNDER 30 S: the clocks stop there and then, so nobody can fall to 0:00 while the other is under it too */
    if(foe.left < T.LIGHT){ me.left = Math.max(me.left - burnt, T.LIGHT - 1); light = me.left < T.LIGHT; }
    else me.left -= burnt;
  }
  return {...withSeat(c, n.seat, me), light, now: n};
}

function step(c, entry, after){
  const seat = entry[0], a = entry[1] || {};
  const mine = !!(c.now && c.now.seat === seat);
  if(mine){
    c = spend(c, entry[2]);
    if(entry[3] && !c.now.played){
      c = {...c, now: {...c.now, played: true}};
      if(!c.light) c = withSeat(c, seat, {defaults: c.seats[seat].defaults + 1});
    }
  }
  /* a turn ended: its player's candle is three such turns away */
  if(after.turn !== c.turn){
    const i = c.turnPlayer, s = c.seats[i];
    if(s.candles < T.CANDLES){
      const back = s.clean + 1 >= T.CANDLE_TURNS;
      c = withSeat(c, i, {clean: back ? 0 : s.clean + 1, candles: s.candles + (back ? 1 : 0)});
    }
    c = {...c, turn: after.turn, turnPlayer: after.turnPlayer};
  }
  const next = J.waitingOn(after);
  /* a blocker declared while the attacker still holds priority is nobody's decision (CR 7.3.2) */
  if(c.now && next === c.now.seat && (mine ? goesOn(a, after) : allow(after) === c.now.kind)){
    if(after.pending && !c.now.more)
      c = {...c, now: {...c.now, more: true, left: Math.max(c.now.left, c.now.light ? T.LIGHT_ROPE : T.ROPE.other)}};
    return c;
  }
  return open(c, after);
}

function playEntry(g, c, entry, reduce){
  const r = (reduce || J.reduce)(g, entry[1], entry[0]);
  if(r.error) return {state: g, clock: c, error: r.error};
  const clock = step(c, entry, r.state);
  const state = clock.light && !r.state.lastLight ? J.lastLight(r.state, {cup: clock.cup}) : r.state;
  return {state, clock, error: null};
}
function foldLog(g, log, o){
  let c = openClock(g, o);
  for(let i = 0; i < (log || []).length; i++){
    const r = playEntry(g, c, log[i]);
    if(r.error) return {state: g, clock: c, error: r.error, at: i};
    g = r.state; c = r.clock;
  }
  return {state: g, clock: c, error: null, at: null};
}

const seconds = (c, ms) => c.now ? Math.max(0, Math.floor((ms > 0 ? ms : 0) / 1000) - T.FREE - c.now.spent) : 0;

/* what the open decision has come to, `ms` after it began; the order is the order it is judged in */
function verdict(c){
  const n = c.now;
  if(!n) return null;
  if(c.match && !c.light && c.seats[n.seat].left <= 0) return "lost";
  if(c.rope && n.left <= 0) return !c.light && c.seats[n.seat].defaults >= T.DEFAULTS - 1 ? "lost" : "default";
  return n.candle ? "candle" : null;
}
const burn = (c, ms) => verdict(spend(c, seconds(c, ms)));
function look(c, ms){
  if(!c.now) return null;
  const at = spend(c, seconds(c, ms)), n = at.now;
  return {seat: n.seat, kind: n.kind, left: c.rope ? n.left : null, burning: c.rope && (n.candle || n.left <= T.SHOW),
    candle: n.candle, candles: at.seats[n.seat].candles, match: at.seats.map(s => s.left), light: at.light, is: verdict(at)};
}

/* A default must move the game ON: a payment taken back leaves its seat deciding again, so it plays until the decision
   is another one. The first entry carries the time and the mark. */
function playDefault(g, c, secs){
  const log = [];
  if(!c.now) return {state: g, clock: c, log, error: null};
  const id = c.now.id, seat = c.now.seat;
  for(let i = 0; i < 200 && c.now && c.now.id === id && !g.over; i++){
    const a = J.defaultFor(g, seat);
    if(!a) return {state: g, clock: c, log, error: "no default"};
    const e = log.length ? [seat, a, 0, 1] : [seat, a, secs || 0, 1];
    const r = playEntry(g, c, e);
    if(r.error) return {state: g, clock: c, log, error: r.error};
    log.push(e); g = r.state; c = r.clock;
  }
  return {state: g, clock: c, log, error: c.now && c.now.id === id && !g.over ? "the default went nowhere" : null};
}

return {T, allow, openClock, step, playEntry, foldLog, seconds, look, burn, playDefault};
});
