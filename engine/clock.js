/* ============================================================
   engine/clock.js — DawnClock: THE RULES OF TIME (docs/MULTIPLAYER.md 2.1 to 2.5, step B1).

   Pure. No timers, no Date, no storage: a caller measures, this file only counts. The clock is a plain object that
   lives BESIDE the game state, never inside it, and every phone gets the same one by folding the same log.

       openClock(state, {match, rope, cup}) -> clock     match: true (the 15 minutes) or whole seconds each; rope: true or a name in ROPES
       step(clock, entry, after)        -> clock     entry = [seat, action, seconds?, isDefault?]; `after` = the state it made
       playEntry(state, clock, entry)       -> {state, clock, error}     the reducer and the clock together, LAST LIGHT included
       foldLog(state, log, opts)           -> {state, clock, error, at}
       allow(state)                     -> "turn" | "block" | "other" | null
       seconds(clock, ms)               -> whole seconds to write on the next entry, `ms` after the DECISION began
       look(clock, ms)                  -> what a screen shows now
       burn(clock, ms)                  -> null | "candle" | "default" | "lost"     what the time so far has come to
       playDefault(state, clock, secs)  -> {state, clock, log}      the default, played until the game has moved on
       late(clock, entry, state?, whole?) -> null | why             may this entry stand? asked before it is played (B4b)
       most(clock)                      -> the whole seconds the open decision may last, the free ones included

   A DECISION, NOT A TAP, OWNS THE ROPE. Choosing a card to pitch, taking it back, adding a blocker, opening a payment
   and cancelling it: none of these moves the game, so none of them brings a fresh rope or fresh free seconds (a finger
   tapping every 1.9 s would otherwise never pay for its time). `seconds` counts from the start of the decision for the
   same reason: rounding is done once, not once a tap. A payment may be opened with one second left, so opening the first
   one in a decision leaves at least the ordinary 30 s.

   THE CLOCK CARRIES ITS OWN NUMBERS (B6a). A friends' table may play to another rope or other minutes (engine/house.js), so `clock.of` holds the ones
   this game is played to, {turn, block, other, candle, match}, and nothing below reads the constants for them.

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
/* THE THREE ROPES of a friends' table (**CEO**, the user may overrule): seconds, and what a candle adds */
const ROPES = {
  normal: {...T.ROPE, candle: T.CANDLE},
  slow: {turn: 120, block: 75, other: 45, candle: 60},
  fast: {turn: 40, block: 25, other: 20, candle: 20}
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
  return {...c, n: id, now: {id, seat, kind, spent: 0, left: c.light ? T.LIGHT_ROPE : c.of[kind],
    candle: false, more: false, played: false, light: c.light}};
}
function openClock(g, o){
  o = o || {};
  const rope = o.rope !== false, whole = o.match === true ? T.MATCH : Number.isInteger(o.match) && o.match > 0 ? o.match : 0;
  const seat = () => ({left: whole || null, candles: T.CANDLES, clean: 0, defaults: 0, used: 0});
  return open({v: 2, n: 0, rope, match: !!whole, cup: !!o.cup, light: false, of: {...(ROPES[o.rope] || ROPES.normal), match: whole},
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
      n.left = c.of.candle; n.candle = true; }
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
      c = {...c, now: {...c.now, more: true, left: Math.max(c.now.left, c.now.light ? T.LIGHT_ROPE : c.of.other)}};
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
  if(n.played) return "default";      /* begun: a default goes on until the game has moved */
  if(c.rope && n.left <= 0) return !c.light && c.seats[n.seat].defaults >= T.DEFAULTS - 1 ? "lost" : "default";
  return n.candle ? "candle" : null;
}
const burn = (c, ms) => verdict(spend(c, seconds(c, ms)));

/* what is left of the rope, the candles still there, the free seconds; and never more than the 15 minutes have left */
function most(c){
  const n = c.now; if(!n) return 0;
  const me = c.seats[n.seat], rope = c.rope ? n.left + (c.light ? 0 : me.candles * c.of.candle) : Infinity;
  return T.FREE + n.spent + Math.min(rope, c.match && !c.light && c.seats[1 - n.seat].left >= T.LIGHT ? me.left : Infinity);
}

/* MAY THIS ENTRY STAND (B4b)? A game played to the clock refuses, on both phones and in the server's replay alike:
     - a move whose own seconds say its time was gone. The number is the mover's word and it stands; what it says is held to it
     - a default played early, or one that is not the plainest answer there is: "the clock did it" may not cover a real choice
     - a third default: the third one is the loss of the game (`timeout`), which its own phone sends
   `g`: the state before the entry. `whole`: it is the whole game, no card hidden, so the default is known to the last card. On a copy
   that hides the other hand only a decision everybody can read is compared (a turn, a reaction, blocks): elsewhere the two copies may
   honestly differ on which answer comes first, and only the replay can say. A concession and one's own `timeout` always stand. */
const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
function late(c, entry, g, whole){
  const n = c.now, seat = entry[0], a = entry[1] || {};
  if(!n || n.seat !== seat || !(c.rope || c.match) || a.t === "concede" || a.t === "timeout") return null;
  const is = verdict(spend(c, entry[2])), out = is === "default" || is === "lost";
  if(!entry[3]) return out ? "its time was gone before it was played" : null;
  if(is === "lost") return "a third default loses the game";
  if(!out) return "the clock played it before the time was gone";
  if(!g || (!whole && (g.pending || g.prompt || g.phase !== "action"))) return null;
  const want = J.defaultFor(g, seat);
  if(!want) return null;
  const full = whole ? J.seal(g, want, seat) : want;
  return Object.keys(want).every(k => eq(want[k], a[k])) && ["cards", "pitch"].every(k => a[k] === undefined || eq(a[k], full[k])) ? null : "the clock plays the plainest answer, and this is another";
}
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

return {T, ROPES, allow, openClock, step, playEntry, foldLog, seconds, look, burn, most, late, playDefault};
});
