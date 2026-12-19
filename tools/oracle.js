/* ============================================================
   tools/oracle.js — ALPHA P2, THE WITNESS'S ORACLE HALF

   For each op kind it can check, compare the state AFTER the op with what the op claims. It READS state only: it is a
   test-side judge of `engine/effects.js`'s `runOps`, never a second copy of an effect (no rule is re-derived here; a
   gate the engine reads, like a life lock or an exposed armour zone, is read off the state or the op, not re-decided).

   THE FEED: `runOps` calls the context's `tap(srcName, op, "pre"|"post", state)` around every op (v7.97). `snap` keeps
   only the numbers a check reads (a state object is copy-on-write per op, so it is never held by reference), and
   `check(kind, op, pre, post)` returns null or the contradiction in words. Nested ops (an op whose branch runs more ops)
   stack: each "post" closes its own "pre".

   Each check has a drill that breaks the op's branch and sees the check fire (`test/oracle.test.js`).
   ============================================================ */
"use strict";
const P = require("../engine/parser.js");

const len = a => (a || []).length;
const actorOf = g => g.actor != null ? g.actor : g.turnPlayer;

function snap(g){
  return {actor: actorOf(g), ga: !!g._gaGrant, rng: g.rng,
    sides: (g.sides || []).map(sd => ({hp: sd.hp, res: sd.res, hand: len(sd.hand), free: P.handFree(sd).length,
      deck: len(sd.deck), grave: len(sd.grave), banish: len(sd.banish), runes: P.runeCount(sd), lifeLock: !!sd.lifeLock,
      tokens: [].concat(sd.board || [], sd.gear || []).filter(b => b && (b.kind === "token" || (b.card && b.card.token) || b.token)).length,
      boardN: len(sd.board) + len(sd.gear), amp: sd.amp || 0, buffNext: sd.buffNext || 0, buffQ: len(sd.buffQ),
      gaNext: !!sd.gaNext, gaNextQ: len(sd.gaNextQ),
      arsGA: !!(sd.arsenal && sd.arsenal._arsGA)}))};
}

const num = v => typeof v === "number" && isFinite(v);

/* kind -> (op, pre, post) => null | "what went wrong". Only the kinds listed are checked; every other kind is counted. */
const CHECKS = {
  draw(op, a, b){
    const v = op[1]; if(!num(v) || v <= 0) return null;
    const i = a.actor, want = Math.min(v, a.sides[i].deck), got = b.sides[i].hand - a.sides[i].hand;
    if(got !== want) return `draw ${v}: hand grew by ${got}, the deck held ${a.sides[i].deck} (want +${want})`;
    if(a.sides[i].deck - b.sides[i].deck !== want) return `draw ${v}: the deck fell by ${a.sides[i].deck - b.sides[i].deck} (want ${want})`;
    return null;
  },
  res(op, a, b){
    const v = op[1]; if(!num(v)) return null;
    const i = a.actor, got = b.sides[i].res - a.sides[i].res;
    return got === v ? null : `res ${v}: resources moved by ${got}`;
  },
  life(op, a, b){
    const v = op[1]; if(!num(v)) return null;
    const i = a.actor, got = b.sides[i].hp - a.sides[i].hp;
    if(got === v || (got === 0 && a.sides[i].lifeLock)) return null;   /* a lock the state carries may fizzle the gain */
    return `life ${v}: life moved by ${got}${a.sides[i].lifeLock ? " (life lock set)" : ""}`;
  },
  rune(op, a, b){
    const v = op[1]; if(!num(v)) return null;
    const i = a.actor, got = b.sides[i].runes - a.sides[i].runes;
    return got >= v ? null : `rune ${v}: runechants rose by ${got}`;
  },
  token(op, a, b){
    if(op[4]) return null;                                   /* a placement gate (an exposed zone) the op carries */
    const i = op[3] === "foe" ? 1 - a.actor : a.actor;
    if(b.sides[i].tokens > a.sides[i].tokens || b.sides[i].boardN > a.sides[i].boardN) return null;
    return `token ${op[1]}: no token appeared for seat ${i}`;
  },
  /* a face-up arsenal rider's go again is a stamp on the card, not the turn's grant (R9: the witness hears that route) */
  ga(op, a, b){ const i = a.actor;
    return b.ga || (b.sides[i].arsGA && !a.sides[i].arsGA) ? null : "ga: no go-again grant recorded"; },
  gaNext(op, a, b){
    const i = a.actor;
    if(op[1]) return b.sides[i].gaNextQ > a.sides[i].gaNextQ ? null : "gaNext (qualified): no grant queued";
    return b.sides[i].gaNext ? null : "gaNext: the next attack carries no go again";
  },
  buffNext(op, a, b){
    const i = a.actor, v = op[1];
    if(op[2] || op[3]) return b.sides[i].buffQ > a.sides[i].buffQ ? null : "buffNext (qualified): no buff queued";
    if(!num(v)) return null;
    const got = b.sides[i].buffNext - a.sides[i].buffNext;
    return got === v ? null : `buffNext ${v}: the next-attack buff moved by ${got}`;
  },
  discardRandom(op, a, b){
    const i = a.actor, x = a.sides[i], y = b.sides[i], v = num(op[1]) ? Math.max(1, op[1]) : 1;
    const lost = x.hand - y.hand;
    if(!x.free) return lost === 0 ? null : `discardRandom: nothing free to take, yet the hand fell by ${lost}`;
    if(lost < 1 || lost > Math.min(v, x.free)) return `discardRandom ${op[1]}: the hand fell by ${lost} (free ${x.free})`;
    const landed = (y.grave - x.grave) + (y.deck - x.deck) + (y.banish - x.banish);
    return landed >= 1 ? null : "discardRandom: the hand shrank but no graveyard, deck or banish grew";
  },
  arcane(op, a, b){
    const v = op[1]; if(!num(v)) return null;
    const j = 1 - a.actor, fell = a.sides[j].hp - b.sides[j].hp, most = v + a.sides[a.actor].amp;
    if(fell < 0) return `arcane ${v}: the target's life ROSE by ${-fell}`;
    if(fell > most) return `arcane ${v}: the target lost ${fell}, more than ${most} (with arcane amp)`;
    return null;   /* less (or none) is a prevention, a soak prompt or an ally target: the engine keeps no record to read */
  },
};

/* An oracle session: feed it the tap's calls, read `found` (contradictions) and `checked` (kind -> count). */
function make(){
  const stack = [], found = [], checked = {};
  return {
    found, checked,
    tap(src, op, phase, g){
      const k = op && op[0];
      if(!CHECKS[k]) return;
      if(phase === "pre"){ stack.push(snap(g)); return; }
      if(phase !== "post" || !stack.length) return;
      const a = stack.pop(), b = snap(g);
      checked[k] = (checked[k] || 0) + 1;
      const why = CHECKS[k](op, a, b);
      if(why) found.push({src: src || "", kind: k, why});
    },
  };
}

module.exports = {snap, CHECKS, make};
