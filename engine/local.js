/* ============================================================
   Dawnblade engine — local.js  ·  A SESSION WITH NO NETWORK (v2.79)

   THE LAST THING KEEPING SOLO AND TABLE APART.

   After v2.77 and v2.78 there is one rules engine: `judge.reduce` drives
   the CR turn structure and calls `effects.js` for the card semantics. But
   the only way to REACH it was `net.js` — a session that needs a second
   phone — so a player alone still went to `Battle`, which is a different
   engine with its own dummy branch inside the rules.

   This is the same session with the network taken out. It exposes exactly
   the surface `TableBoard` already drives:

       submit(action) -> null | reason      state()  seq()  hash()
       seat()  status()  stats()

   so the board does not learn a second way to play a game. `net.js`'s own
   `loopback()` proves that shape is enough; this proves it does not need
   a channel at all.

   WHAT MAKES IT A GAME RATHER THAN A HALF ONE is the OTHER seat. It is
   given a `policy` — `sparring.act`, or anything else that answers "what
   do you do" — and after every accepted action it lets that seat act
   until it has nothing left to say. Solo, hotseat and network then differ
   only in what is calling `reduce`, which is the whole point of the
   rebuild.

   THREE RULES IT KEEPS, EACH BECAUSE BREAKING IT COST SOMETHING:

   1. THE POLICY PROPOSES AND THE JUDGE DISPOSES. Every action from the
      policy goes through the same `reduce`, and a refusal is RECORDED
      rather than swallowed — `sparring.js`'s contract is that a refusal
      is always a bug in the policy, and a session that quietly ate them
      would make that contract unenforceable from the outside.

   2. IT NEVER ANSWERS FOR THE PLAYER. A prompt addressed to the local
      seat stays live and waits. `autoAnswer` is offered to the OTHER seat
      only, through the policy — a session that helpfully answered your
      sheet would be making your decisions.

   3. IT TERMINATES. The policy loop is bounded, and a bound that is hit
      is reported as a stall rather than spun on. An unanswerable prompt
      or a policy that proposes the same refused action forever is a real
      failure mode — it turned seven drills red in v2.78 — and it must
      look like one.

   PACED, AND HEARD (Table Talk TT0, v7.18; docs/archive/TABLE-TALK.md §4.4). A
   person across a real table plays one card at a time and says it. Two
   options, both OFF unless passed, so nothing that already calls
   `createLocal` moves:
     `pace`   — a number of ms, or `(prev, action, next) => ms`. The other
                seat's actions are applied ONE PER TICK and the board is
                pushed after each, so a board can show and announce each
                play before the next. The first tick after a push is asked
                as `pace(null, null, state)`. A tick re-asks the policy of
                the state as it then stands, so a tick that finds nothing to
                do (the player acted, the game ended) simply stops. The same
                states are reached as unpaced, one push at a time
                (test/local.test.js proves it on real games).
     `onStep` — `({seat, action, prev, next})`, for EVERY accepted action,
                either seat's, paced or not: what a board needs to say what
                just happened (engine/announce.js reads exactly this).
   `later`/`cancel` replace setTimeout/clearTimeout (drills drive the ticks
   by hand). `nudge()` runs a waiting tick now; `dispose()` drops it (the board
   unmounting).
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory();
  else root.DawnLocal = factory();
})(typeof self!=="undefined" ? self : this, function(){

/* How many actions the other seat may take between two of yours. A whole
   turn of theirs is a few dozen — most of them passes, which is the CR's
   own shape — so this is generous by an order of magnitude and exists
   only so a loop cannot spin. */
const STEP_LIMIT = 400;

function createLocal(o){
  o = o || {};
  const seat = o.seat != null ? o.seat : 0;
  const other = 1 - seat;
  const reduce = o.reduce, legal = o.legal;
  if(typeof reduce !== "function") throw new Error("local.js: no reduce");

  let state = o.state || null;
  let seq = 0;
  let status = state ? "ready" : "empty";
  const stats = {sent: 0, refused: 0, policy: 0, policyRefused: 0, stalls: 0};

  const emit = e => { if(o.onEvent) o.onEvent(e); };
  const push = () => { if(o.onState) o.onState(state); };
  /* every accepted action, either seat's: the states either side of it (Table Talk's announcer) */
  const heard = (who, a, prev) => { if(o.onStep) o.onStep({seat: who, action: a, prev, next: state}); };

  /* PACED (v7.18): one policy action per tick, `pace` ms apart; `run` counts this run's actions for the bound */
  const paced = !!o.pace;
  const later = o.later || ((fn, ms) => setTimeout(fn, ms));
  const cancel = o.cancel || (h => clearTimeout(h));
  let tick = null, run = 0;
  const paceOf = (prev, a, next) => {
    const ms = typeof o.pace === "function" ? o.pace(prev, a, next) : +o.pace;
    return ms > 0 ? ms : 0;
  };
  const schedule = ms => {
    if(tick != null) cancel(tick);
    tick = later(() => { tick = null; policyTick(); }, ms);
  };

  /* ONE ACTION OF THE OTHER SEAT'S: false when it had nothing to do or was
     stopped (a refusal, the bound), true when an action was applied. Shared
     by the unpaced loop and the paced tick, so the two cannot drift. */
  function policyStep(){
    if(!state || state.over) return false;
    if(run >= STEP_LIMIT){
      stats.stalls++;
      emit({t: "stalled", reason: "the other seat took " + STEP_LIMIT + " actions without stopping"});
      return false;
    }
    const a = o.policy(state, other);
    if(!a) return false;
    const prev = state;
    const out = reduce(state, a, other);
    if(out.error){
      /* A REFUSAL IS ALWAYS A BUG IN THE POLICY (sparring.js's own
         contract), so it is surfaced rather than retried — retrying the
         same refused action is how a loop becomes a spin. */
      stats.policyRefused++;
      emit({t: "policy-refused", action: a, reason: out.error});
      return false;
    }
    state = out.state; seq++; stats.policy++; run++;
    heard(other, a, prev);
    return {a, prev};
  }
  function policyTick(){
    const did = policyStep();
    if(!did) return;
    push();
    schedule(paceOf(did.prev, did.a, state));
  }

  /* THE OTHER SEAT TAKES ITS TURN. Called after every accepted action —
     including the very first push — because whether it has anything to do
     depends entirely on where the rules just left the game, and that is a
     question only `reduce` can answer. Paced, it only schedules the first
     tick; unpaced, it runs to the end now. */
  function runPolicy(){
    if(!o.policy) return;
    run = 0;
    if(paced){ schedule(paceOf(null, null, state)); return; }
    while(policyStep());
  }

  /* One action from the local player. Returns null when it was accepted,
     or the judge's reason — the same contract `net.js`'s submit has, so
     the board's single dispatch point does not change. */
  function submit(a){
    if(!state) return "no game";
    const why = legal ? legal(state, a, seat) : null;
    if(why){ stats.refused++; emit({t: "refused", reason: why}); return why; }
    const out = reduce(state, a, seat);
    if(out.error){ stats.refused++; emit({t: "refused", reason: out.error}); return out.error; }
    const prev = state;
    state = out.state; seq++; stats.sent++;
    heard(seat, a, prev);
    /* paced, the player's own move shows at once and the other seat answers tick by tick */
    if(paced){ push(); runPolicy(); }
    else { runPolicy(); push(); }
    return null;
  }

  /* Called once by the board when it mounts. The other seat may be ON THE
     PLAY, in which case the game must not sit waiting for a player whose
     turn it is not — this is the same thing `Battle`'s opponent-first
     opening does, and forgetting it is a board that looks frozen. */
  function start(){
    if(!state) return;
    status = "ready";
    if(paced){ push(); runPolicy(); }
    else { runPolicy(); push(); }
  }

  return {
    submit, start,
    state:  () => state,
    seq:    () => seq,
    seat:   () => seat,
    isHost: () => true,
    status: () => status,
    stats:  () => ({...stats}),
    /* The board reports a hash beside the sequence so a stuck game can be
       described in one line, exactly as at a networked table. There is
       nobody to disagree with here, so it is diagnostic rather than a
       desync check — supplied by the caller, because hashing is wire.js's
       job and this module has no business importing it for a report. */
    hash:   () => o.hash ? o.hash(state) : null,
    /* PACED (v7.18): whether the other seat has a tick waiting; NUDGE runs it now (a tap that
       dismisses the announcement brings the next play forward: nobody waits on an animation);
       DISPOSE drops it (the board unmounting) */
    busy:    () => tick != null,
    nudge:   () => { if(tick != null){ cancel(tick); tick = null; policyTick(); } },
    dispose: () => { if(tick != null){ cancel(tick); tick = null; } },
    /* A local session has no channel, so these exist to keep the surface
       identical rather than to do anything. A board that has to ask which
       kind of session it holds is a board with two ways to play a game. */
    receive(){}, tick(){}, resync(){}, join(){}
  };
}

/* what one finished game was, from `mySeat`'s side: "w" | "l" | "d", or null while there is no result (a game left open). A concession is a loss
   (CR 4.5.3c). ui/circuit-play.js files a game by it. */
function outcomeOf(over, mySeat){
  if(!over || typeof over !== "object") return null;
  if(over.winner === null || over.winner === undefined) return over.how ? "d" : null;
  return over.winner === mySeat ? "w" : "l";
}

return {createLocal, STEP_LIMIT, outcomeOf};
});
