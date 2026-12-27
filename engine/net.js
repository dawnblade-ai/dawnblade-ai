/* ============================================================
   Dawnblade engine — net.js (Phase B, roadmap steps 7 & 8)

   TWO PHONES, ONE GAME.

   ---- THE TRANSPORT RECOMMENDATION ------------------------------------

   The question was WebSockets or something else. For Phase B — friend vs
   friend, no accounts — it is **WebRTC DataChannel**, and the reason is
   not preference, it is the hosting:

     GitHub Pages serves static files. There is nothing there to terminate
     a WebSocket. A `ws://` transport is not a different library, it is a
     backend to build, pay for and keep awake — which is Phase C's job
     (ROADMAP-MULTIPLAYER.md step 9), not Phase B's.

   WebRTC gets two phones talking with no backend at all: a room code, a
   free signalling relay, and a peer-to-peer channel. Trystero or PeerJS,
   both CDN-loadable, both no build step. Configure the channel RELIABLE
   and ORDERED — a turn-based game wants correctness, not latency, and
   this module assumes in-order delivery (a gap is treated as a dead
   channel and triggers a resync rather than being reassembled).

   AND YET THIS MODULE MENTIONS NEITHER. It takes a `send` function and
   exposes a `receive` method; that is the entire transport contract.
   Three reasons that seam earns its keep:

     1. Phase C wants a WebSocket to an authoritative server. Same seam,
        a ~15-line adapter — `wsAdapter` below is that adapter, written.
     2. It is testable headlessly. `loopback()` wires two sessions
        together in memory, with drop and delay controls, so packet loss
        and reconnect are drilled instead of hoped for.
     3. Nothing here can be broken by a CDN library changing its API.

   ---- WHY THERE IS A SEQUENCER ----------------------------------------

   Both peers run the same reducer over the same ordered action log from
   the same seed, which needs a TOTAL ORDER on actions. In this game the
   order is very nearly free, because **priority is the lock**: the rules
   already guarantee that at most one seat may act at a time, so there is
   almost nothing to arbitrate.

   Almost. CR 7.3.2 makes declaring defenders a free, simultaneous
   game-state action, and CR 7.3.3 gives the turn-player a priority window
   in that same defend step. So in exactly one step of the game, both
   seats can legally act at the same instant — the defender declaring
   blockers while the attacker plays an instant. Two peers each applying
   their own action first would diverge right there.

   So one peer (the room host) is the SEQUENCER. It assigns the order and
   nothing else. It is deliberately NOT authoritative over outcomes: both
   peers run the identical reducer and both verify the result. That
   distinction is what keeps Phase C's move to a real server a RELOCATION
   of the sequencer rather than a rewrite of the client.

   NO CLIENT-SIDE PREDICTION. The guest waits for the commit before
   applying its own action. Prediction buys ~100ms on a turn-based game
   and costs rollback, which is where lockstep implementations go to die.

   ---- THE DESYNC CANARY -----------------------------------------------

   Every commit carries the sequencer's post-apply state hash. The
   follower applies, hashes, compares, and on mismatch stops trusting
   itself and resyncs. The roadmap is blunt about why this is not optional
   — "silent desync is the characteristic failure of lockstep netcode and
   it is miserable to debug after the fact" — so when it fires, the
   session keeps the state it had, diffs it against the snapshot that
   fixes it, and reports the PATHS that differed. A mismatch therefore
   arrives as `sides/1/grave/0/uid` rather than as two hex strings.

   RESYNC IS CHEAP FIRST, EXPENSIVE SECOND. The sequencer keeps a journal
   of recent commits; a peer that missed three actions is sent those three
   actions (~100 bytes), not the whole board (~20-100KB). A peer that has
   fallen further behind, or that has actually diverged, gets a snapshot.
   Phones background aggressively and drop channels — on mobile this path
   is normal operation, not an error case.

   ---- REFEREE MODE (HIDDEN HANDS H2, `o.referee`) ----------------------
   Lockstep gives both phones the full state: the other hand, both decks'
   order and the seed (HIDDEN-HANDS.md §1). In referee mode the HOST runs
   `referee.js` on the full state and is the only phone that reduces; the
   guest holds a MIRROR of its own seat's view and applies per-seat commits
   (an action with slot handles, a delta, the view's fingerprint). The guest
   sends intents only, and the host refuses one that names the host's seat.
   The canary, the journal, catch-up and snapshots are the same machinery on
   views instead of states. The host's own screen gets ITS seat's view too.

   WHEN THE HOST DROPS the game PAUSES (`pause`): the guest cannot take over,
   because it holds no hidden card — that is the point. The host persists
   (`persist`) after every commit, a restarted host session takes it back
   (`o.restore`), and the guest's `join` lands it on SNAPSHOT(seatView).
   At game end the host sends REVEAL: the seed's secret half and the full
   log, so the guest can replay every shuffle (`referee.verifyGame`).

   ---- JUDGE MODE (HIDDEN HANDS H3, `createJudgeSession`) ---------------
   The same referee on a THIRD device: `refereeHost` with BOTH seats remote
   (the H2 host is that body with one seat remote and its own local), so
   neither player's phone holds the deck. Each player's phone is a plain
   referee guest and cannot tell a judge from a host. hub.js binds channels
   to seats and owns the lobby; this module only sees `receive(seat, m)`.

   ---- NO TIMERS -------------------------------------------------------
   Nothing here calls setInterval. Heartbeats are driven by the app
   calling `tick()`, which keeps the module testable and keeps a
   backgrounded phone from being declared dead by its own code.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory(require("./wire.js"), require("./referee.js"), require("./clock.js"));
  else root.DawnNet = factory(root.DawnWire, root.DawnReferee, root.DawnClock);
})(typeof self!=="undefined" ? self : this, function(W, R, K){

const PROTO = W.PROTO;

/* Message types. Kept short because every one of them crosses a phone
   network, and flat because a discriminated union is all this needs. */
const MSG = {
  HELLO:    "hello",     /* guest -> host: I would like to play            */
  WELCOME:  "welcome",   /* host -> guest: accepted (or refused, and why)  */
  SNAPSHOT: "snapshot",  /* host -> guest: the whole game, one JSON object */
  INTENT:   "intent",    /* guest -> host: I would like to do this         */
  COMMIT:   "commit",    /* host -> all:   this happened, at this sequence */
  NACK:     "nack",      /* host -> guest: refused, and why                */
  RESYNC:   "resync",    /* peer -> host:  I am at N, catch me up          */
  CATCHUP:  "catchup",   /* host -> peer:  here are the commits you missed */
  REVEAL:   "reveal",    /* host -> guest: the game is over; the seed and the full log */
  PART:     "part",      /* host -> guest: one piece of a message too big for one frame */
  PROPOSE:  "propose",   /* lean host -> guest: my action; stamp your cards it turns public */
  NEED:     "need",      /* lean host, restored and behind -> guest: the moves I lost */
  ANSWER:   "answer",    /* lean guest -> host: the cards of mine it turns public (maybe none) */
  HEAD:     "head",      /* lean, both ways: my signature on the game as it stands after move n */
  PING:     "ping",
  PONG:     "pong"
};

/* How many commits the sequencer keeps for cheap catch-up. Twenty is
   several turns of a real game and a few KB of memory; past that a
   snapshot is both simpler and smaller than the replay would be. */
const JOURNAL = 20;

/* THE LARGEST FRAME A REFEREE SESSION SENDS. test/table.test.js pins 16KB
   as what a WebRTC data channel carries reliably (a 97KB snapshot was once
   dropped with no error). A guest's view grows with the feed — a reconnect
   late in a game measured ~40KB — so a bigger message is sent in PARTs of
   this many characters and reassembled. */
const CHUNK = 12000;

function createSession(o){
  o = o || {};
  const seat    = o.seat != null ? o.seat : 0;
  const host    = !!o.host;
  const reduce  = o.reduce;
  const legal   = o.legal || (() => null);
  const catalog = o.catalog || null;
  const send    = o.send || (() => {});
  const onState = o.onState || (() => {});
  const onEvent = o.onEvent || (() => {});
  /* Pins what "the same game" means. Two clients on different card data
     rehydrate bare dictionary keys into different cards, so this is
     checked at the handshake and the match is refused rather than played
     to a silent divergence. DATA_VER belongs here. */
  const build   = o.build || null;
  /* THE SEAL (M13 S2c part 4): `o.seal(state, action, seat)` (judge.seal)
     rewrites an action at the moment it leaves its OWNER's client, where the
     owner's own side is whole — a confirm names the picked uids and the pay's
     pitch, so the other seat's lean state can replay it. Absent = unchanged. */
  const sealer  = typeof o.seal === "function" ? o.seal : null;

  if(typeof reduce !== "function") throw new Error("net: a reduce(state, action, seat) is required");
  if(o.referee) return createRefereeSession(o);
  if(o.lean) return createLeanSession(o);

  let state    = o.state || null;
  let seq      = 0;
  let status   = host ? "ready" : "new";
  let journal  = [];                 /* host only: recent commits, for catch-up */
  let inflight = null;               /* guest only: the intent awaiting a commit */
  let queued   = [];                 /* guest only: submits made while one is in flight */
  let nextId   = 1;
  let suspect  = null;               /* the state we no longer trust, kept for the diff */
  const stats  = {sent: 0, recv: 0, commits: 0, desyncs: 0, resyncs: 0, nacks: 0,
                  snapshots: 0, bytesOut: 0, rtt: null};

  const out = m => { stats.sent++; stats.bytesOut += JSON.stringify(m).length; send(m); };
  const evt = (t, d) => onEvent({t, seat, seq, ...(d || {})});

  const snapshotMsg = () => {
    const wire = W.encode(state, {catalog});
    stats.snapshots++;
    return {t: MSG.SNAPSHOT, seq, wire, size: W.sizeOf(wire)};
  };

  /* Apply one action locally. The single funnel — local submits, remote
     commits and catch-up replays all land here, so there is exactly one
     description of how an action becomes a state. */
  function apply(action, bySeat, source, atSeq){
    const r = reduce(state, action, bySeat);
    if(r.error) return r.error;
    state = r.state;
    seq = atSeq != null ? atSeq : seq + 1;
    onState(state, {seq, action, seat: bySeat, source, hash: W.hash(state)});
    return null;
  }

  /* ---- the sequencer side -------------------------------------------- */
  function sequence(action, bySeat, id){
    const why = legal(state, action, bySeat);
    if(why){ stats.nacks++; out({t: MSG.NACK, id, reason: why}); evt("refused", {reason: why, action}); return why; }
    const err = apply(action, bySeat, bySeat === seat ? "local" : "remote");
    if(err){ stats.nacks++; out({t: MSG.NACK, id, reason: err}); return err; }
    const commit = {t: MSG.COMMIT, seq, seat: bySeat, action, id, h: W.hash(state)};
    journal.push(commit);
    if(journal.length > JOURNAL) journal = journal.slice(-JOURNAL);
    stats.commits++;
    out(commit);
    return null;
  }

  /* ---- the public surface -------------------------------------------- */

  /* Offer an action. The guest checks legality locally FIRST so an
     illegal tap never leaves the phone, then waits for the sequencer. */
  function submit(action){
    if(status !== "ready") return "session is " + status;
    const why = legal(state, action, seat);
    if(why){ evt("refused", {reason: why, action, local: true}); return why; }
    if(sealer) action = sealer(state, action, seat);
    if(host) return sequence(action, seat, 0);
    /* One in flight at a time. A double-tap therefore queues instead of
       racing, and the second submit is re-checked against the state the
       first one produced — which is the state it will actually run on. */
    if(inflight){ queued.push(action); return null; }
    inflight = {id: nextId++, action};
    out({t: MSG.INTENT, id: inflight.id, seat, action});
    return null;
  }

  function pump(){
    if(host || inflight || !queued.length || status !== "ready") return;
    const a = queued.shift();
    const why = legal(state, a, seat);
    if(why){ evt("refused", {reason: why, action: a, local: true}); return pump(); }
    inflight = {id: nextId++, action: sealer ? sealer(state, a, seat) : a};
    out({t: MSG.INTENT, id: inflight.id, seat, action: inflight.action});
  }

  /* `force` demands a snapshot instead of a log replay. THE TWO CASES ARE
     NOT INTERCHANGEABLE. A peer that merely MISSED actions can be sent
     those actions. A peer whose state has actually diverged cannot: it
     would replay the same log over the same wrong state and arrive at the
     same wrong answer, having spent a round trip to learn nothing. And it
     is already level with the sequencer on `seq`, so the cheap path would
     decide it needs nothing at all and send silence. */
  function requestResync(reason, force){
    stats.resyncs++;
    status = "resyncing";
    evt("resync-requested", {reason, have: seq, force: !!force});
    out({t: MSG.RESYNC, have: seq, seat, force: !!force});
  }

  function adopt(wire, atSeq){
    const before = suspect || state;
    state = W.decode(wire, {catalog});
    seq = atSeq;
    status = "ready";
    inflight = null;
    /* THE PAYOFF. A hash mismatch names two hex strings; this names the
       fields. Only computed when we actually distrusted ourselves, so a
       clean first join pays nothing for it. */
    if(suspect){
      const paths = W.diffPaths(suspect, state);
      evt("desync-resolved", {paths});
      suspect = null;
    }
    onState(state, {seq, action: null, seat: null, source: "snapshot", hash: W.hash(state)});
    pump();
  }

  function receive(m){
    if(!m || typeof m !== "object") return;
    stats.recv++;
    switch(m.t){

      case MSG.HELLO: {
        if(!host) return;
        const why = vet(m);
        if(why){ status = "refused"; out({t: MSG.WELCOME, accepted: false, reason: why}); evt("refused-peer", {reason: why}); return; }
        out({t: MSG.WELCOME, accepted: true, seat: 1 - seat, proto: PROTO, wireV: W.WIRE_V, seq});
        out(snapshotMsg());
        evt("peer-joined", {});
        return;
      }

      case MSG.WELCOME: {
        if(!m.accepted){ status = "refused"; evt("refused-by-host", {reason: m.reason}); return; }
        status = "handshaking";
        return;
      }

      case MSG.SNAPSHOT: {
        try { adopt(m.wire, m.seq); evt("snapshot-applied", {size: m.size}); }
        /* A snapshot that will not decode is fatal and must say so: the
           alternative is playing on against a state we know is wrong. */
        catch(e){ status = "refused"; evt("snapshot-failed", {reason: String(e.message || e)}); }
        return;
      }

      case MSG.INTENT: {
        if(!host) return;                       /* only the sequencer orders */
        if(status !== "ready") return;
        sequence(m.action, m.seat, m.id);
        return;
      }

      case MSG.COMMIT: {
        if(host) return;                        /* the sequencer authored it */
        if(m.id && inflight && inflight.id === m.id) inflight = null;
        /* A repair is already in flight and will bring us current. Applying
           commits underneath it would race the snapshot and could wind the
           sequence backwards when it lands. */
        if(status === "resyncing") return;
        if(m.seq <= seq) return;                /* duplicate — apply-once by seq */
        if(m.seq !== seq + 1){                  /* a gap: the channel dropped something */
          requestResync("sequence gap: at " + seq + ", received " + m.seq);
          return;
        }
        const err = apply(m.action, m.seat, m.seat === seat ? "local" : "remote", m.seq);
        if(err){
          /* The sequencer accepted an action this peer's reducer rejects.
             The two are running different code or different state; either
             way this peer is no longer entitled to an opinion. */
          suspect = state;
          requestResync("reducer disagreed: " + err, true);
          return;
        }
        const mine = W.hash(state);
        if(m.h && m.h !== mine){
          stats.desyncs++;
          suspect = state;
          evt("desync", {expected: m.h, local: mine, action: m.action});
          requestResync("state hash mismatch at seq " + m.seq, true);
          return;
        }
        stats.commits++;
        pump();
        return;
      }

      case MSG.NACK: {
        stats.nacks++;
        if(inflight && inflight.id === m.id) inflight = null;
        evt("nacked", {reason: m.reason});
        pump();
        return;
      }

      case MSG.RESYNC: {
        if(!host) return;
        const from = m.have | 0;
        const have = journal.length ? journal[0].seq : seq + 1;
        /* FORCE IS CHECKED FIRST, and that ordering is the whole fix. A
           peer that has DIVERGED is usually level on `seq` — it applied
           the action, it just got a different answer — so every cheap
           test says it needs nothing, or needs a replay of a log it has
           already run. Sending that replay makes it fail identically and
           ask again: a repair loop that never terminates and never says
           why. It asked for the board; give it the board. */
        if(m.force){ out(snapshotMsg()); evt("snapshot-sent", {from, forced: true}); return; }
        /* Otherwise cheap first: a peer three actions behind costs a few
           hundred bytes of commits instead of the whole board. */
        if(from >= have - 1 && from < seq){
          out({t: MSG.CATCHUP, from, commits: journal.filter(c => c.seq > from)});
          evt("catchup-sent", {from, count: seq - from});
        } else if(from < seq){
          out(snapshotMsg());
          evt("snapshot-sent", {from});
        }
        return;
      }

      case MSG.CATCHUP: {
        if(host) return;
        for(const c of m.commits || []){
          if(c.seq <= seq) continue;
          if(c.seq !== seq + 1){ requestResync("catch-up gap"); return; }
          const err = apply(c.action, c.seat, "remote", c.seq);
          if(err || (c.h && W.hash(state) !== c.h)){
            suspect = state;
            /* `force` skips straight to a snapshot: replaying the log
               again would reproduce exactly the same divergence. */
            stats.resyncs++; status = "resyncing";
            out({t: MSG.RESYNC, have: seq, seat, force: true});
            evt("catchup-failed", {at: c.seq});
            return;
          }
        }
        status = "ready";
        evt("catchup-applied", {to: seq});
        pump();
        return;
      }

      case MSG.PING:  out({t: MSG.PONG, t0: m.t0}); return;
      case MSG.PONG:  if(m.t0 != null) stats.rtt = now() - m.t0; return;
    }
  }

  /* The handshake is where a mismatched build is caught. Every one of
     these refusals is a silent divergence that did not happen. */
  function vet(m){
    if(m.proto !== PROTO)     return "protocol mismatch: " + m.proto + " vs " + PROTO;
    if(m.wireV !== W.WIRE_V)  return "wire version mismatch: v" + m.wireV + " vs v" + W.WIRE_V;
    if(build && m.build && m.build !== build)
      return "build mismatch: " + m.build + " vs " + build + " — check APP_VER / DATA_VER on both clients";
    const mine = catalog ? W.catalogHash(catalog) : null;
    if(mine && m.catalog && mine !== m.catalog)
      return "card data mismatch — one client is on a stale DATA_VER cache";
    if(m.seat === seat) return "seat " + seat + " is taken";
    return null;
  }

  const now = () => (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();

  return {
    /* the guest opens the conversation */
    join(){
      if(host) return;
      status = "handshaking";
      out({t: MSG.HELLO, proto: PROTO, wireV: W.WIRE_V, seat, build,
           catalog: catalog ? W.catalogHash(catalog) : null});
    },
    submit, receive,
    /* Heartbeat, driven by the app rather than a timer in here. A phone
       that backgrounds mid-match often leaves a half-open channel that
       never fires onclose, so a missing pong is the real liveness signal. */
    tick(){ if(status === "ready") out({t: MSG.PING, t0: now()}); },
    resync(){ requestResync("requested by the app"); },

    state:    () => state,
    seq:      () => seq,
    seat:     () => seat,
    isHost:   () => host,
    status:   () => status,
    hash:     () => (state ? W.hash(state) : null),
    snapshot: () => W.encode(state, {catalog}),
    stats:    () => ({...stats}),
    /* Load a state into a fresh host — used when the match begins, and by
       drills that want a pinned board. */
    load(s){ state = s; seq = 0; journal = []; status = host ? "ready" : status; }
  };
}

/* ---- lean mode (M13 S3c, SERVER-LEAN.md "Play") ---------------------------
   EACH SEAT STEPS ITS OWN LEAN COPY. Nobody holds the full state: a seat's own side is whole, the foe's hidden
   zones are placeholders (view.js `mask`), and a card's identity crosses only in an action's `rv` the moment the
   step turns it public — each OWNER stamps its own cards (`o.stamp` = judge.ownReveals). The host is still only
   the SEQUENCER (the defend step's simultaneity, as above). The round trips:
     guest acts: INTENT (its sealed action + its own reveals) -> host stamps ITS part, applies -> COMMIT.
     host acts:  PROPOSE -> guest stamps its part -> ANSWER -> host applies -> COMMIT. Always: the guest's part is
                 needed on ~1% of steps (a clash, a foe-deck banish, an end-phase draw from the known bottom), and
                 no cheap test on the host's copy finds all of them (measured, handoff 53).
   THE CANARY is `o.common(state)` (view.js `common`), what both copies agree on, never the whole copy.
   NO SNAPSHOTS, EVER: a host's lean copy holds its own hand and deck order. A guest that missed commits gets them
   from the log (the host keeps all of it: the log is public by construction, and S4 replays it); a guest that
   DIVERGED replays the whole log from its own start state, and if it still parts the session stops ("diverged")
   — there is nothing either phone may send the other that would repair it, and the S4 audit decides the game.
   A GAME SURVIVES A PHONE CALL (B2, v9.25). Either page may die at any moment and come back from its own save (`kept()`,
   written by `o.save` BEFORE the frame it covers leaves the phone, so what the other phone has seen, this one remembers):
     - HELLO says how far the guest is (`have`) and what that looks like (`hh`). The host sends only what is missing. A guest
       whose copy does not match the log at that move replays the whole log from its own start, as before.
     - A RESTORED host may be the one behind (an iPhone can lose the last writes of a page it kills). It takes nothing from its
       player until a guest has said HELLO; if the guest holds more, the host asks (NEED) and takes those moves from the
       guest's log, each through its own reducer and against its hash. Only then, and only once: a host in play is never told
       what happened. Of its OWN moves it takes back only those it had signed (below); anything after is cut on both phones.
     - A step still in flight goes out again under its own number: the host's PROPOSE, the guest's INTENT. The number tells a
       repeat from a new step, so nothing is played twice and nobody chooses again after showing a card.
   THE CLOCK RIDES THE LOG (B3; engine/clock.js, docs/MULTIPLAYER.md 2.5). A commit is a clock entry: `s`, the whole seconds its
   player spent beyond the free ones (left out at 0), and `d: 1` when the clock played it. The MOVER'S phone measures, from the moment
   it saw the decision open, by the wall and not by ticks; both copies fold the same entries (`K.playEntry`), and `h` covers the clock
   with the board, so the two phones cannot come to think different things about the time. The other phone measures too, and keeps a gap
   over 5 s as `drift`: a game worth looking at, never a verdict.
   SIGNED HEADS (B3; engine/heads.js, `o.heads`, null when either page cannot sign). After every move each phone signs what the
   game has come to, and each keeps the other's newest signature. So a restored host can tell its own moves from ones made up for
   it, and a host that "forgets" a move it signed is not followed back.
   A MOVE TAKEN BACK IS A MOVE (B6c; engine/back.js, `o.back`, null at every table whose sheet does not say so). The log only grows: `{t: "back", to, at}` puts board
   and clock where they stood after move `to`, on both copies, from what each remembers of its own; hash, signature and replay need nothing new. The seat that ALLOWS
   it plays it, and the other phone takes it only when it asked (`asked`): so neither can take a move back alone.
   o: createSession's, plus {lean: true, save(), restore: {log, out, next, began, head}, stamp(state, action, seat) -> rv[], common(state)
      -> object, clock: {match, rope, cup} (the lobby's), heads, wall() -> ms (drills), rests (a friends' table: `rest`),
      pack(action) / unpack(action) (slim the rv cards for the wire; identity by default)} */
const LONGEST = 86400, DRIFT = 5;                 /* seconds: the most one entry may claim; the gap between two phones worth a note */
const secsOf = s => Number.isInteger(s) && s > 0 ? Math.min(s, LONGEST) : 0;
const entryOf = c => c.d ? [c.seat, c.action, secsOf(c.s), 1] : [c.seat, c.action, secsOf(c.s)];
/* one entry onto a game played to a clock: refused when the clock says it could not have been played (clock.js `late`), here and in the replay alike.
   `whole`: no card is hidden from this copy */
const timed = (g, k, e, reduce, whole) => { const why = K.late(k, e, g, whole); return why ? {error: "out of time: " + why} : K.playEntry(g, k, e, reduce); };
/* what both copies agree on after a move: the board both can see, and the clock */
const agreed = (common, g, clock) => W.hash({g: common(g), k: clock});
function createLeanSession(o){
  const seat = o.seat != null ? o.seat : 0, host = !!o.host, reduce = o.reduce;
  const legal = o.legal || (() => null), catalog = o.catalog || null, build = o.build || null;
  const send = o.send || (() => {}), onState = o.onState || (() => {}), onEvent = o.onEvent || (() => {});
  const sealer = typeof o.seal === "function" ? o.seal : null;
  const stamp = typeof o.stamp === "function" ? o.stamp : (() => []);
  const commonOf = typeof o.common === "function" ? o.common : (st => st);
  const pack = o.pack || (a => a), unpack = o.unpack || (a => a);
  const copts = o.clock || {}, H = o.heads || null, dealt = st => st ? K.openClock(st, copts) : null;
  const BK = o.back || null, isBack = a => !!BK && BK.isBack(a);
  let start = o.state || null;
  let line = null; const asked = {};  /* the game's timeline (engine/back.js), and every move this seat has asked back, as "to|at" */
  let state = start, clock = dealt(start), seq = 0, status = host ? "ready" : "new";
  let hm = null;                      /* the last fingerprint: one move asks for it three times */
  const hashOf = () => (hm && hm.g === state && hm.k === clock ? hm : (hm = {g: state, k: clock, h: agreed(commonOf, state, clock)})).h, h0 = () => start ? agreed(commonOf, start, dealt(start)) : null;
  /* when the open decision began, by both of this phone's clocks: a sleeping page stops one, a changed phone clock moves the other */
  const wall = o.wall || null, stamp0 = () => wall ? {d: wall(), p: null} : {d: Date.now(), p: now()};
  /* A FRIENDS' CLOCK RESTS (B6a) while a phone is away: `rested` is what the open decision had cost when it began to, null while the time runs */
  let rested = null;
  const since = b => rested != null && b === began ? rested : Math.max(0, (wall ? wall() : Date.now()) - b.d, b.p == null ? 0 : now() - b.p);
  const ago = ms => wall ? {d: wall() - ms, p: null} : {d: Date.now() - ms, p: now() - ms};
  function rest(on){
    if(!!on === (rested != null)) return;
    if(on){ rested = began ? since(began) : 0; fair = false; } else { if(began) began = ago(rested); rested = null; }
  }
  let began = null, fair = true;      /* `fair`: the link has held since the decision began, so this phone may measure the other's time */
  let telling = false;                /* moves told again after a dropped link: their time was measured when they were made, or not at all */
  const drift = [];
  /* the heads: `trail[n]` what move n came to (chain, seat waited on, clocks); `theirs` the other phone's newest signature */
  let trail = [{c: ""}], theirs = null, signed = 0, signing = false;
  let log = [];                       /* host: every commit (the record S4 replays); guest: the ones it applied */
  let inflight = null, queued = [], nextId = 1;
  let proposal = null;                /* host: its own action, waiting on the guest's ANSWER */
  let held = [];                      /* host: guest intents that arrived while a proposal was out */
  let parts = null, partId = 0;
  let behind = false, needAt = null;  /* a restored host: the guest may hold moves this phone lost (needAt: where it last asked for them) */
  let deaf = null;                    /* a ranked game: the move at which this phone stopped listening to the line (`alone`) */
  const save = () => { if(o.save) try { o.save(); } catch(_){ /* a full or closed store: the game goes on, it only cannot come back */ } };
  const stats = {sent: 0, recv: 0, commits: 0, desyncs: 0, resyncs: 0, nacks: 0, proposals: 0, answered: 0, bytesOut: 0, rtt: null};
  const out = m => { const str = JSON.stringify(m); stats.sent++; stats.bytesOut += str.length;
    if(str.length <= CHUNK) return send(m);
    const id = ++partId, n = Math.ceil(str.length / CHUNK);
    for(let i = 0; i < n; i++) send({t: MSG.PART, id, i, n, s: str.slice(i * CHUNK, (i + 1) * CHUNK)}); };
  const evt = (t, d) => onEvent({t, seat, seq, ...(d || {})});
  function now(){ return (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now(); }
  const withRv = (a, rv) => { const b = {...a}; delete b.rv; return rv && rv.length ? {...b, rv} : b; };
  /* the actor's part: sealed on its own whole side, its own reveals stamped on its own copy */
  const partOf = (a, s) => isBack(a) ? [] : stamp(state, a, s);
  const own = a => { if(isBack(a)) return {t: a.t, to: a.to, at: a.at}; if(sealer) a = sealer(state, a, seat); const b = {...a}; delete b.rv; return withRv(b, stamp(state, b, seat)); };

  /* whole seconds my open decision has cost so far, beyond what its earlier entries already carry; `ms`: when the tap came */
  const spentBy = ms => clock && clock.now && clock.now.seat === seat && began ? secsOf(K.seconds(clock, ms)) : 0;
  const tapped = () => began ? since(began) : 0;
  /* one entry onto this copy: the board, the clock, the trail. The one place a lean game moves. */
  function advance(c){
    let r;
    if(isBack(c.action)){ const why = BK.mayBack(line, c.seat, c.action); if(why) return "a move cannot be taken back: " + why; r = BK.at(line, c.action.to); }
    else r = timed(state, clock, entryOf(c), reduce);
    if(r.error) return r.error;
    const id = isBack(c.action) ? null : clock.now && clock.now.id;
    state = r.state; clock = r.clock; seq++;
    if(BK){ line = BK.entry(line, {...c, seq}, state, clock); }
    if(!began || !clock.now || clock.now.id !== id){ began = stamp0(); fair = rested == null; if(rested != null) rested = 0; }
    if(H) trail[seq] = {c: H.chain(trail[seq - 1].c, hashOf()), on: clock.now ? clock.now.seat : null,
      k: clock.seats.map(x => [x.left, x.used, x.candles, x.defaults])};
    return null;
  }
  function rewind(){ state = start; clock = dealt(start); seq = 0; log = []; trail = [{c: ""}]; if(BK && start) line = BK.newLine(state, clock); }
  if(start){ began = stamp0(); if(BK) line = BK.newLine(state, clock); }
  function apply(c, source){
    /* asked for here, or no part of this game: a move of ours comes back only at our own word, in a log told again as well */
    if(isBack(c.action) && c.seat !== seat && !asked[c.action.to + "|" + c.action.at]) return "nobody here asked for a move back";
    if(!isBack(c.action) && c.seat !== seat && fair && !telling && source === "remote" && clock.now && clock.now.seat === c.seat && began){
      const saw = secsOf(K.seconds(clock, since(began))), said = secsOf(c.s);
      if(Math.abs(saw - said) > DRIFT && drift.length < 200) drift.push({seq: seq + 1, said, saw});
    }
    const err = advance(c);
    if(err) return err;
    onState(state, {seq, action: c.action, seat: c.seat, source, hash: hashOf()});
    return null;
  }
  /* sign the game as it stands. Signing takes a moment, so a burst of moves is signed once, at its end. */
  function sign(again){
    if(again) signed = 0;
    if(!H || signing || !seq || signed === seq || status === "diverged") return;
    const n = seq, c = trail[n].c; signing = true;
    H.sign(H.text({n, ...trail[n]})).then(g => { signing = false; signed = n;
      if(trail[n] && trail[n].c === c) out({t: MSG.HEAD, n, g}); sign(); }, () => { signing = false; });
  }
  function hearHead(m){
    if(!H || !(m.n > 0) || m.n > seq || (theirs && m.n <= theirs.n) || typeof m.g !== "string" || m.g.length > 128) return;
    const hd = {n: m.n, ...trail[m.n]};
    H.verify(H.text(hd), m.g).then(ok => {
      if(!ok) return evt("bad-head", {at: m.n});
      if(!theirs || m.n > theirs.n) theirs = {...hd, g: m.g};
    });
  }
  /* the chain these commits come to at move n, from what this copy holds before the first of them (no replay: `h` is checked when they are played) */
  function chainAt(commits, from, n){
    let c = trail[from] ? trail[from].c : null;
    for(const x of commits) if(c != null && x.seq > from && x.seq <= n) c = x.seq === ++from ? H.chain(c, x.h) : null;
    return from === n ? c : null;
  }
  /* host: the action is whole (both parts stamped) */
  /* NO `legal` here: a foe's action names its own hidden cards, placeholders on this copy until its `rv` is
     unrevealed — which `reduce` does first (judge.unreveal). The reducer's refusal is the NACK. */
  function sequence(action, bySeat, id, s, d){
    const time = {...(secsOf(s) ? {s: secsOf(s)} : {}), ...(d ? {d: 1} : {})};
    const err = apply({seat: bySeat, action, ...time}, bySeat === seat ? "local" : "remote");
    if(err){ stats.nacks++; if(bySeat !== seat) out({t: MSG.NACK, id, reason: err}); return err; }
    const c = {t: MSG.COMMIT, seq, seat: bySeat, action: pack(action), id, ...time, h: hashOf()};
    log.push(c); stats.commits++; save(); out(c); sign();
    return null;
  }
  /* host: a guest intent gets the host's part, then is sequenced */
  function fromGuest(m){
    const a = unpack(m.action), ra = Array.isArray(a.rv) ? a.rv : [];
    sequence(withRv(a, ra.concat(partOf(a, m.seat))), m.seat, m.id, m.s, m.d);
  }
  function drain(){ while(!proposal && held.length) fromGuest(held.shift()); }

  /* `t` {isDefault}: the clock played it, not the player. A step that waits its turn is timed by its tap, not by the wire. */
  /* "Too late" is said here, before anything leaves this phone: `s` is worked out once and the other phone holds it to the same rule */
  const intent = () => ({t: MSG.INTENT, id: inflight.id, seat, action: pack(inflight.action), ...(inflight.s ? {s: inflight.s} : {}), ...(inflight.d ? {d: 1} : {})});
  function submit(action, t){
    if(status !== "ready") return "session is " + status;
    const back = isBack(action), why = back ? BK.mayBack(line, seat, action) : legal(state, action, seat);
    if(why){ evt("refused", {reason: why, action, local: true}); return why; }
    const id = clock.now && clock.now.id;
    if(back && (host ? proposal : inflight)) return "a move is on its way";
    if(host ? proposal : inflight){ queued.push({action, id, ms: t && t.ms != null && t.of === id ? t.ms : tapped(), d: !!(t && t.isDefault)}); return null; }
    /* a step that waited while the game moved on to a new decision has cost that one nothing. `t.ms`: a button held to act counts from the press (ui/rope.js) */
    const s = back ? 0 : spentBy(t && t.ms != null ? (t.of === id ? t.ms : 0) : tapped()), d = t && t.isDefault ? 1 : 0;
    const gone = back ? null : K.late(clock, d ? [seat, action, s, 1] : [seat, action, s], state);
    if(gone){ evt("late", {reason: gone, action, isDefault: !!d}); return "out of time: " + gone; }
    const step = {id: nextId++, action: own(action), s, d};
    if(host){
      proposal = step; stats.proposals++; save();
      out({t: MSG.PROPOSE, id: step.id, seq: seq + 1, seat, action: pack(step.action)});
      return null;
    }
    inflight = step; save();
    out(intent());
    return null;
  }
  function pump(){
    if((host ? proposal : inflight) || !queued.length || status !== "ready") return;
    const q = queued.shift();
    if(submit(q.action, {isDefault: q.d, ms: q.ms, of: q.id})) return pump();
  }
  function requestResync(reason, force){
    stats.resyncs++; status = "resyncing";
    evt("resync-requested", {reason, have: seq, force: !!force});
    out({t: MSG.RESYNC, have: force ? 0 : seq, seat, force: !!force});
  }
  /* guest: one commit onto its copy; false = parted */
  function take(c){
    const err = apply({...c, action: unpack(c.action)}, c.seat === seat ? "local" : "remote");
    if(err) return "reducer disagreed: " + err;
    if(c.h && c.h !== hashOf()){ stats.desyncs++; return "state hash mismatch at seq " + c.seq; }
    log.push(c); stats.commits++;
    if(c.seat === seat) nextId = Math.max(nextId, (c.id | 0) + 1);   /* a number once played is never used again, whatever this page forgot */
    save();
    return null;
  }
  /* host: what a guest at `have` still needs (its hash there proves it is on this game), then the step still out */
  function bring(have, hh){
    const at = have > 0 && have <= seq && log[have - 1] && log[have - 1].h === hh ? have : 0;
    if(seq > 0 || have > 0) out({t: MSG.CATCHUP, from: at, commits: log.slice(at)});
    if(proposal) out({t: MSG.PROPOSE, id: proposal.id, seq: seq + 1, seat, action: pack(proposal.action)});
  }
  /* a saved game, replayed from this seat's own start: the reducer and every agreed hash must still say yes */
  const past = [];
  function restore(k){
    if(BK) (k.asked || []).forEach(x => { asked[x] = 1; });
    for(const c of k.log || []){
      const a = unpack(c.action), prev = state, err = advance({...c, action: a});
      if(err) throw new Error("move " + c.seq + ": " + err);
      if(c.seq !== seq) throw new Error("move " + c.seq + " is out of order");
      if(c.h && c.h !== hashOf()) throw new Error("move " + c.seq + " no longer comes out the same");
      log.push(c); past.push({seat: c.seat, action: a, prev, next: state});
    }
    nextId = Math.max(1, k.next | 0); fair = false;
    /* the time this page was gone counts: the decision began when it began. At a table whose clock rests it does not (`rest`) */
    if(k.began && clock.now && clock.now.id === k.began.id && k.began.at > 0) began = o.rests ? ago(k.began.ms > 0 ? k.began.ms : 0) : {d: k.began.at, p: null};
    if(o.rests) rest(true);
    if(H && k.head && trail[k.head.n] && trail[k.head.n].c === k.head.c) theirs = k.head;
    const x = k.out && k.out.action ? {id: k.out.id, action: unpack(k.out.action), s: secsOf(k.out.s), d: k.out.d ? 1 : 0} : null;
    if(host) proposal = x; else inflight = x;
    behind = host; status = host ? "waiting" : "new";
  }
  if(o.restore) restore(o.restore);

  /* ---- B4: WHAT THE SERVER'S JUDGE IS SHOWN, AND WHAT IT PASSES ON (engine/court.js) ----
     `stand` is this phone's word on where the game is: its head, signed now, the moves the other phone has not signed for, and its own step
     when the other phone has not taken it. `hear` takes the other phone's word: the moves missing here, then its step, which this phone FINISHES
     (its own reveals after the other's, the same bytes the line would have made). So a game whose line is cut goes on through the judge. */
  const headAt = n => n ? {n, ...trail[n]} : {n: 0, c: "", ...(k => ({on: k.now ? k.now.seat : null, k: k.seats.map(x => [x.left, x.used, x.candles, x.defaults])}))(dealt(start))};
  const bare = c => ({seq: c.seq, seat: c.seat, action: c.action, id: c.id, ...(c.s ? {s: c.s} : {}), ...(c.d ? {d: 1} : {}), h: c.h});
  async function stand(){
    if(!H || !start || status === "diverged") return null;
    const n = seq, at = headAt(n), known = theirs, x = host ? proposal : inflight, moves = log.slice(known ? known.n : 0).map(bare);
    const step = x && at.on === seat ? {id: x.id, action: pack(x.action), s: x.s || 0, d: x.d ? 1 : 0} : null;
    const g = await H.sign(H.text(at)), sg = step ? await H.sign(H.stepText(at, step)) : null;
    if(seq !== n || (host ? proposal : inflight) !== x) return stand();      /* the game moved while this was being signed */
    return {at: {...at, g}, known, moves, step: step ? {...step, g: sg} : null};
  }
  /* a move of this phone's own that comes back from the other: only the step it showed, whatever the other added to it */
  const mine = c => { const x = host ? proposal : inflight, plain = a => { const b = {...a}; delete b.rv; return JSON.stringify(b); };
    return !!x && x.id === c.id && plain(pack(x.action)) === plain(c.action); };
  /* A PAGE THAT CAME BACK TO A RANKED GAME AND FOUND NO LINE (B4c). It waits (`status`) because the other phone may hold moves it lost; ui/settle.js `lone` says
     when that is ruled out, and then this seat plays on through the judge. A line that opens later still asks who is behind. The same for a line that is there and
     never lets this phone be ready (another build, or a page that means it): `shut` stops listening to it until the game has moved. */
  const alone = shut => { if(!H || status === "ready" || status === "diverged" || status === "reading") return false; status = "ready"; if(shut) deaf = seq; evt("alone", {shut: !!shut}); pump(); return true; };
  /* the server has checked the signatures. -> null, or why the two games part */
  function hear(p){
    if(status === "diverged") return "this game has parted";
    const was = seq; telling = true;
    try {
      for(const c of p.moves || []){
        if(c.seq <= seq){ if(log[c.seq - 1].h !== c.h) return "the two games part at move " + c.seq; continue; }
        if(c.seq !== seq + 1) return "moves are missing before " + c.seq;
        if(c.seat === seat && !mine(c)) return "a move this phone never made";
        const why = take({...c, t: MSG.COMMIT});
        if(why) return why;
        if(c.seat === seat){ if(host) proposal = null; else inflight = null; save(); }
      }
    } finally { telling = false; if(seq !== was) fair = false; }
    if(p.at.n === seq && (headAt(seq).c !== p.at.c || headAt(seq).on !== p.at.on)) return "the two games part at move " + seq;
    if(p.at.n > seq) return "moves are missing after " + seq;
    if(!theirs || p.at.n > theirs.n) theirs = p.at;
    const x = p.step;
    if(x && p.at.n === seq && p.at.on === 1 - seat){
      const a = unpack(x.action), rv = Array.isArray(a.rv) ? a.rv : [];
      const whole = withRv(a, rv.concat(stamp(state, a, 1 - seat)));
      if(host){ const err = sequence(whole, 1 - seat, x.id, x.s, x.d); if(err) return "its step is refused: " + err; }
      else {
        const time = {...(secsOf(x.s) ? {s: secsOf(x.s)} : {}), ...(x.d ? {d: 1} : {})};
        fair = false;
        const err = apply({seat: 1 - seat, action: whole, ...time}, "remote");
        if(err) return "its step is refused: " + err;
        log.push({t: MSG.COMMIT, seq, seat: 1 - seat, action: pack(whole), id: x.id, ...time, h: hashOf()}); stats.commits++; save();
      }
    }
    if(host) drain();
    if(seq !== was){ sign(); pump(); }
    return null;
  }
  function receive(m){
    if(!m || typeof m !== "object" || deaf === seq) return;
    stats.recv++;
    switch(m.t){
      case MSG.HELLO: {
        if(!host) return;
        const why = vet(m);
        if(why){ out({t: MSG.WELCOME, accepted: false, reason: why}); evt("refused-peer", {reason: why}); return; }
        const have = m.have | 0; parts = null; fair = false;
        if(status === "diverged") return;
        /* the line was cut and this guest finished our step through the judge (`hear`): its moves are asked for, not taken back. Once a move, so that nobody holds a host waiting by asking */
        if(H && have > seq && !behind && needAt !== seq) behind = true;
        if(behind){
          if(have <= seq) behind = false;                 /* else it stays behind until the moves are here, however often the link drops on the way */
          else { needAt = seq; status = "waiting"; out({t: MSG.NEED, have: seq}); evt("behind", {have: seq, theirs: have}); return; }
        }
        status = "ready";
        /* the guest built its own start (the lobby's matchSpec); it must agree with ours before a step */
        out({t: MSG.WELCOME, accepted: true, seat: 1 - seat, proto: PROTO, wireV: W.WIRE_V, seq, lean: true, h0: h0()});
        bring(have, m.hh);
        evt("peer-joined", {}); sign(true); pump();
        return;
      }
      /* the restored host is behind: this guest's log is the longer one */
      case MSG.NEED: {
        if(host) return;
        out({t: MSG.CATCHUP, from: m.have | 0, commits: log.slice(m.have | 0), ...(theirs ? {head: theirs} : {})});
        return;
      }
      case MSG.WELCOME: {
        if(!m.accepted){ status = m.parted ? "diverged" : "refused"; evt(m.parted ? "diverged" : "refused-by-host", {reason: m.reason}); return; }
        if(!m.lean){ status = "refused"; evt("refused-by-host", {reason: "the host is not playing the lean protocol"}); return; }
        if(m.h0 && start && m.h0 !== h0()){ status = "diverged"; evt("start-mismatch", {expected: m.h0, local: h0()}); return; }
        status = m.seq > 0 || seq > 0 ? "resyncing" : "ready";
        evt("joined", {}); if(status === "ready"){ sign(true); again([]); }
        return;
      }
      case MSG.INTENT: {
        if(!host || status !== "ready") return;
        if(m.seat === seat){ out({t: MSG.NACK, id: m.id, reason: "seat " + seat + " is the host's"}); return; }
        /* a repeat after a dropped link: already played, or already waiting its turn */
        if(m.id && (log.some(c => c.seat === m.seat && c.id === m.id) || held.some(x => x.id === m.id))) return;
        if(proposal){ held.push(m); return; }
        fromGuest(m);
        return;
      }
      case MSG.PROPOSE: {
        if(host || status !== "ready") return;
        if(m.seq > seq + 1){ requestResync("a proposal from seq " + m.seq + " while at " + seq); return; }
        /* this phone finished the step itself while the line was down (`hear`): its part again, out of the move it made */
        if(m.seq === seq && seq && log[seq - 1].id === m.id && log[seq - 1].seat === m.seat)
          return out({t: MSG.ANSWER, id: m.id, rv: (log[seq - 1].action.rv || []).slice(((m.action || {}).rv || []).length)});
        if(m.seq !== seq + 1) return;
        /* our part of the host's step: only what the step turns public of OUR cards */
        const a = unpack(m.action);
        stats.answered++;
        out({t: MSG.ANSWER, id: m.id, rv: pack({rv: partOf(a, m.seat)}).rv || []});
        return;
      }
      case MSG.ANSWER: {
        if(!host || !proposal || proposal.id !== m.id) return;
        const p = proposal; proposal = null;
        const ra = Array.isArray(p.action.rv) ? p.action.rv : [];
        const rb = Array.isArray(m.rv) ? unpack({rv: m.rv}).rv || [] : [];
        sequence(withRv(p.action, ra.concat(rb)), seat, p.id, p.s, p.d);
        drain(); pump();
        return;
      }
      case MSG.COMMIT: {
        if(host) return;
        if(m.id && inflight && inflight.id === m.id && m.seat === seat) inflight = null;
        if(status !== "ready") return;
        if(m.seq <= seq) return;
        if(m.seq !== seq + 1){ requestResync("sequence gap: at " + seq + ", received " + m.seq); return; }
        const why = take(m);
        if(why){ evt("desync", {reason: why, action: m.action}); requestResync(why, true); return; }
        sign(); pump();
        return;
      }
      case MSG.HEAD: hearHead(m); return;
      case MSG.NACK: {
        stats.nacks++;
        if(inflight && inflight.id === m.id){ inflight = null; save(); }
        evt("nacked", {reason: m.reason}); pump();
        return;
      }
      case MSG.RESYNC: {
        if(!host) return;
        const from = m.force ? 0 : (m.have | 0);
        out({t: MSG.CATCHUP, from, commits: log.filter(c => c.seq > from)});
        evt("catchup-sent", {from, count: seq - from, forced: !!m.force});
        if(proposal) out({t: MSG.PROPOSE, id: proposal.id, seq: seq + 1, seat, action: pack(proposal.action)});
        sign(true);
        return;
      }
      case MSG.CATCHUP: {
        if(host){
          if(status !== "waiting") return;
          status = "reading";
          const cs = Array.isArray(m.commits) ? m.commits : [], hd = m.head;
          if(!H) return returned(cs, Infinity);
          if(!hd || !(hd.n > seq) || chainAt(cs, seq, hd.n) !== hd.c) return returned(cs, seq);
          H.own(H.text(hd), hd.g).then(ok => { if(status === "reading") returned(cs, ok ? hd.n : seq); });
          return;
        }
        if(status === "diverged") return;                 /* parted for good: nothing that comes after makes it ready again */
        const replay = (m.from | 0) === 0 && seq > 0;
        /* the whole game again, but without a move the host once signed: it is taking that move back */
        if(replay && theirs && chainAt(m.commits || [], 0, theirs.n) !== theirs.c){
          status = "diverged"; evt("diverged", {at: theirs.n, reason: "the other phone no longer has a move it had signed"}); return; }
        const was = {id: clock.now && clock.now.id, began, rested};
        if(replay) rewind();
        telling = true;
        for(const c of m.commits || []){
          if(c.seq <= seq) continue;
          const why = c.seq !== seq + 1 ? "catch-up gap" : take(c);
          if(why){
            /* a replay from our own start that still parts: no message can repair it */
            telling = false;
            if(replay || (m.from | 0) === 0){ status = "diverged"; evt("diverged", {at: c.seq, reason: why}); return; }
            requestResync(why, true); return;
          }
        }
        status = "ready"; telling = fair = false;
        if(replay && clock.now && clock.now.id === was.id){ began = was.began; if(rested != null) rested = was.rested; }
        evt("catchup-applied", {to: seq, replay}); sign(true);
        if(replay){ inflight = null; save(); pump(); } else again(m.commits || []);
        return;
      }
      case MSG.PART: {
        if(!parts || parts.id !== m.id) parts = {id: m.id, n: m.n, got: 0, s: new Array(m.n)};
        if(parts.s[m.i] == null){ parts.s[m.i] = String(m.s); parts.got++; }
        if(parts.got === parts.n){
          const whole = parts.s.join(""); parts = null;
          let msg; try { msg = JSON.parse(whole); } catch(_){ requestResync("a message arrived broken", true); return; }
          stats.recv--; receive(msg);
        }
        return;
      }
      case MSG.PING: out({t: MSG.PONG, t0: m.t0, seq: host ? seq : undefined}); return;
      /* a guest whose last commits were lost hears of it here, the host's seq riding the heartbeat */
      case MSG.PONG: if(m.t0 != null) stats.rtt = now() - m.t0;
        if(!host && status === "ready" && m.seq > seq) requestResync("the host is at " + m.seq + ", this phone at " + seq);
        return;
    }
  }
  /* guest: back on the host's game. Its own step was played (it is in what came), or it goes out once more under its number */
  function again(got){
    if(inflight && got.some(c => c.seat === seat && c.id === inflight.id)){ inflight = null; save(); }
    if(inflight) out(intent());
    else pump();
  }
  /* host, restored: the moves it lost, as the guest tells them. Up to move `lim` this phone's own signature vouches for them (Infinity: a game
     without keys, on the guest's word). After it only the guest's OWN moves count, which it could make again now; the first move of
     this seat's that nobody signed ends the telling, and the guest is sent the game as it stands here. */
  function returned(cs, lim){
    let cut = false; telling = true;
    for(const c of cs){
      if(c.seq <= seq) continue;
      if(c.seat === seat && c.seq > lim && !mine(c)){ cut = true; break; }
      const why = c.seq !== seq + 1 ? "catch-up gap" : take(c);
      if(why){ status = "diverged"; out({t: MSG.WELCOME, accepted: false, parted: true, reason: why}); evt("diverged", {at: c.seq, reason: why}); return; }
      if(proposal && c.seat === seat && c.id === proposal.id) proposal = null;
    }
    telling = behind = false;
    if(cut) for(const c of cs) if(c.seat === seat) nextId = Math.max(nextId, (c.id | 0) + 1);
    save(); status = "ready"; fair = false;
    out({t: MSG.WELCOME, accepted: true, seat: 1 - seat, proto: PROTO, wireV: W.WIRE_V, seq, lean: true, h0: h0()});
    if(cut){ evt("cut-back", {to: seq, theirs: cs[cs.length - 1].seq}); out({t: MSG.CATCHUP, from: 0, commits: log.slice()}); }
    bring(seq, log.length ? log[seq - 1].h : null);
    evt("peer-joined", {}); sign(true); pump();
  }
  function vet(m){
    if(m.proto !== PROTO) return "protocol mismatch: " + m.proto + " vs " + PROTO;
    if(m.wireV !== W.WIRE_V) return "wire version mismatch: v" + m.wireV + " vs v" + W.WIRE_V;
    if(build && m.build && m.build !== build) return "build mismatch: " + m.build + " vs " + build + " — check APP_VER / DATA_VER on both clients";
    const mine = catalog ? W.catalogHash(catalog) : null;
    if(mine && m.catalog && mine !== m.catalog) return "card data mismatch — one client is on a stale DATA_VER cache";
    if(m.seat === seat) return "seat " + seat + " is taken";
    if(!m.lean) return "the guest is not playing the lean protocol";
    return null;
  }
  return {
    join(){ if(host || status === "diverged") return; status = "handshaking"; parts = null; fair = false;
      out({t: MSG.HELLO, proto: PROTO, wireV: W.WIRE_V, seat, build, lean: true, catalog: catalog ? W.catalogHash(catalog) : null, have: seq, hh: seq ? hashOf() : null}); },
    submit, receive,
    /* the heartbeat; the host also re-sends a proposal still unanswered (a lost frame; the guest answers twice
       harmlessly: only the first ANSWER with its id is taken) */
    tick(){ if(status === "ready" || status === "resyncing") out({t: MSG.PING, t0: now()});
      if(host && proposal) out({t: MSG.PROPOSE, id: proposal.id, seq: seq + 1, seat, action: pack(proposal.action)}); },
    resync(){ if(!host) requestResync("requested by the app"); },
    state: () => state, seq: () => seq, seat: () => seat, isHost: () => host, status: () => status,
    hash: () => (state ? hashOf() : null), log: () => log.slice(), stats: () => ({...stats}), lean: true,
    /* the time as both phones hold it, and how long the open decision has run on this one (clock.js `look`, `burn` take the pair) */
    clock: () => clock, ms: tapped,
    /* what this phone can show a judge of a game that stopped: the other phone's newest signature, and where the two disagreed on the time */
    proof: () => ({head: theirs, drift: drift.slice()}), stand, hear, alone, rest,
    /* a move back (engine/back.js): what may be asked now; the word that this seat asks it, which is never forgotten: a yes may be on its way */
    back: () => BK && line ? BK.find(line, seat) : null, line: () => line, wish: x => { asked[x.to + "|" + x.at] = 1; save(); },
    /* this phone's own step still out (the host's PROPOSE awaiting its ANSWER, a guest's INTENT awaiting its COMMIT) or queued */
    pending: () => !!(host ? proposal : inflight) || queued.length > 0,
    /* what this phone must remember to come back (o.restore reads it): the moves, its own step still out, the next number */
    kept(){ const x = host ? proposal : inflight; return {log, out: x ? {id: x.id, action: pack(x.action), s: x.s, d: x.d} : null, next: nextId,
      began: clock && clock.now && began ? {id: clock.now.id, at: Math.round((wall ? wall() : Date.now()) - since(began)), ...(o.rests ? {ms: Math.round(since(began))} : {})} : null, head: theirs, ...(BK ? {asked: Object.keys(asked)} : {})}; },
    past: () => past.splice(0),
    snapshot(){ throw new Error("net: a lean session never snapshots (its copy holds its own hidden cards)"); },
    load(st){ if(seq) throw new Error("net: a lean session loads only before its first step"); start = st; rewind(); began = stamp0(); }
  };
}

/* ---- referee mode ------------------------------------------------------ */
/* THE REFEREE'S END OF THE WIRE, for any number of REMOTE seats (HIDDEN HANDS
   H2 and H3). The H2 host is this with one remote seat and its own seat local;
   the H3 JUDGE is this with both seats remote and no seat of its own. One body,
   so a judge cannot drift from the host it generalises.
   o: {state, reduce, legal, check, catalog, build, restore, remote: [seats],
       send(seat, m), onCommit(r, bySeat), onEvent(e)} */
function refereeHost(o){
  const remote  = (o.remote || []).slice();
  const legal   = o.legal || (() => null);
  const catalog = o.catalog || null;
  const build   = o.build || null;
  const sendTo  = o.send || (() => {});
  const onCommit = o.onCommit || (() => {});
  const evt     = o.onEvent || (() => {});
  /* `seatView`: the sabotage drills' seam (referee.js's), passed through */
  const ref = R.createReferee({state: o.state, reduce: o.reduce, legal, check: o.check || null, catalog, seatView: o.seatView});
  if(o.restore) ref.restore(decodeSaved(o.restore, catalog));
  const journal = {};               /* remote seat -> its recent commits, for catch-up */
  for(const s of remote) journal[s] = [];
  const stats = {sent: 0, recv: 0, commits: 0, desyncs: 0, resyncs: 0, nacks: 0, snapshots: 0, bytesOut: 0, rtt: null};
  const out = (seat, m) => { stats.sent++; stats.bytesOut += JSON.stringify(m).length; sendTo(seat, m); };
  const now = () => (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
  let revealedOut = null;

  const snapshotMsg = seat => {
    const snap = ref.snapshot(seat);
    stats.snapshots++;
    const wire = W.encode(snap.view, {catalog});
    return {t: MSG.SNAPSHOT, seq: snap.seq, wire, h: snap.h, size: W.sizeOf(wire)};
  };
  /* Send `m` whole, or in parts no bigger than CHUNK. */
  let partId = 0;
  const outBig = (seat, m) => {
    const str = JSON.stringify(m);
    if(str.length <= CHUNK) return out(seat, m);
    const id = ++partId, n = Math.ceil(str.length / CHUNK);
    for(let i = 0; i < n; i++) out(seat, {t: MSG.PART, id, i, n, s: str.slice(i * CHUNK, (i + 1) * CHUNK)});
  };

  /* one funnel, local and remote intents alike */
  function sequence(action, bySeat, id){
    const r = ref.intent(bySeat, action);
    if(r.error){ stats.nacks++; if(remote.indexOf(bySeat) >= 0) out(bySeat, {t: MSG.NACK, id, reason: r.error}); evt({t: "refused", seat: bySeat, reason: r.error, action}); return r.error; }
    for(const s of remote){
      const c = {t: MSG.COMMIT, id: s === bySeat ? id : 0, ...r.commits[s]};
      journal[s].push(c);
      if(journal[s].length > JOURNAL) journal[s] = journal[s].slice(-JOURNAL);
      out(s, c);
    }
    stats.commits++;
    onCommit(r, bySeat);
    return null;
  }

  function vet(m, chan){
    if(m.proto !== PROTO)     return "protocol mismatch: " + m.proto + " vs " + PROTO;
    if(m.wireV !== W.WIRE_V)  return "wire version mismatch: v" + m.wireV + " vs v" + W.WIRE_V;
    if(build && m.build && m.build !== build)
      return "build mismatch: " + m.build + " vs " + build + " — check APP_VER / DATA_VER on both clients";
    const mine = catalog ? W.catalogHash(catalog) : null;
    if(mine && m.catalog && mine !== m.catalog) return "card data mismatch — one client is on a stale DATA_VER cache";
    if(remote.indexOf(m.seat) < 0) return "seat " + m.seat + " is taken";
    if(chan != null && m.seat !== chan) return "this channel is seat " + chan + "'s";
    return null;
  }

  /* A frame from a remote seat. `chan` is the seat the channel belongs to
     (null: the one remote seat of an H2 host, which reads the seat off HELLO). */
  function receive(m, chan){
    if(!m || typeof m !== "object") return;
    stats.recv++;
    const seat = chan != null ? chan : remote[0];
    switch(m.t){
      case MSG.HELLO: {
        const why = vet(m, chan);
        if(why){ out(seat, {t: MSG.WELCOME, accepted: false, reason: why}); evt({t: "refused-peer", seat, reason: why}); return; }
        out(seat, {t: MSG.WELCOME, accepted: true, seat: m.seat, proto: PROTO, wireV: W.WIRE_V, seq: ref.seq(), referee: true});
        outBig(seat, snapshotMsg(seat));
        evt({t: "peer-joined", seat});
        if(ref.over() && revealedOut) outBig(seat, revealedOut);
        return;
      }
      case MSG.INTENT: {
        /* A PHONE ACTS FOR ITS OWN SEAT ONLY. In lockstep both phones ran
           the reducer and a forged seat desynced; here the referee's word is
           the game, so it checks. */
        if(m.seat !== seat){ stats.nacks++; out(seat, {t: MSG.NACK, id: m.id, reason: "you sit in seat " + seat}); return; }
        sequence(m.action, seat, m.id);
        return;
      }
      case MSG.RESYNC: {
        const from = m.have | 0, j = journal[seat], seq = ref.seq();
        const have = j.length ? j[0].seq : seq + 1;
        if(m.force){ outBig(seat, snapshotMsg(seat)); evt({t: "snapshot-sent", seat, from, forced: true}); return; }
        if(from >= have - 1 && from < seq){
          outBig(seat, {t: MSG.CATCHUP, from, commits: j.filter(c => c.seq > from)});
          evt({t: "catchup-sent", seat, from, count: seq - from});
        } else if(from !== seq){ outBig(seat, snapshotMsg(seat)); evt({t: "snapshot-sent", seat, from}); }
        return;
      }
      case MSG.PING:  out(seat, {t: MSG.PONG, t0: m.t0}); return;
      case MSG.PONG:  if(m.t0 != null) stats.rtt = now() - m.t0; return;
    }
  }

  return {
    ref, sequence, receive, stats: () => ({...stats}),
    ping(seat){ out(seat, {t: MSG.PING, t0: now()}); },
    /* once the game is over: the seed's secret half and the full log, to every remote seat */
    reveal(extra){
      if(!ref.over()) return "the game is not over";
      revealedOut = {t: MSG.REVEAL, seq: ref.seq(), log: ref.log(), over: JSON.parse(JSON.stringify(ref.state().over)), ...(extra || {})};
      for(const s of remote) outBig(s, revealedOut);
      return null;
    },
    persist: () => encodeSaved(ref.persist(), catalog)
  };
}

/* THE GUEST'S END: a MIRROR of its own seat's view, fed by commits. Never
   reduces. The same for an H2 guest (the host's referee) and an H3 player
   (the judge's): the guest cannot tell, and does not need to. */
function createRefereeSession(o){
  const seat    = o.seat != null ? o.seat : 0;
  const host    = !!o.host;
  const foe     = 1 - seat;
  const legal   = o.legal || (() => null);
  const catalog = o.catalog || null;
  const send    = o.send || (() => {});
  const onState = o.onState || (() => {});
  const onEvent = o.onEvent || (() => {});
  const build   = o.build || null;
  const sealer  = typeof o.seal === "function" ? o.seal : null;   /* see createSession */
  const sealed  = a => sealer ? sealer(view, a, seat) : a;

  let view = null, seq = 0;
  const show = (source, action, bySeat) => onState(view, {seq, action: action || null, seat: bySeat != null ? bySeat : null, source, hash: W.hash(view)});
  const evt = (t, d) => onEvent({t, seat, seq, ...(d || {})});

  if(host){
    /* THE H2 HOST: the referee with the guest's seat remote and its own local.
       Its own screen gets ITS seat's view, exactly what a guest would see. */
    const H = refereeHost({...o, remote: [foe], send: (_s, m) => send(m),
      onEvent: e => { const {t, ...d} = e; evt(t, d); },
      onCommit: (r, bySeat) => { seq = r.seq; view = H.ref.view(seat); show(bySeat === seat ? "local" : "remote", r.commits[seat].action, bySeat); }});
    view = H.ref.view(seat); seq = H.ref.seq();
    const submit = action => {
      const why = legal(view, action, seat);
      if(why){ evt("refused", {reason: why, action, local: true}); return why; }
      return H.sequence(sealed(action), seat, 0);
    };
    return {
      join(){}, submit, receive: m => H.receive(m, null),
      tick(){ H.ping(foe); },
      resync(){}, pause(){},
      reveal: extra => H.reveal(extra),
      revealed: () => null, hashes: () => ({}),
      state: () => view, seq: () => seq, seat: () => seat,
      isHost: () => true, isReferee: () => true, status: () => "ready",
      hash: () => (view ? W.hash(view) : null),
      snapshot: () => W.encode(view, {catalog}),
      stats: H.stats,
      /* what to keep on the phone so a reload resumes the game */
      persist: H.persist,
      log: () => H.ref.log(),
      full: () => H.ref.state(),
      violations: () => H.ref.violations()
    };
  }

  const mir = R.createMirror({catalog, seat});
  let status  = "new";
  let pausedWhy = null;
  let inflight = null, queued = [], nextId = 1;
  let revealed = null;              /* the referee's post-game reveal */
  const hashes = {};                /* seq -> the view fingerprint it was shown */
  const stats = {sent: 0, recv: 0, commits: 0, desyncs: 0, resyncs: 0, nacks: 0, snapshots: 0, bytesOut: 0, rtt: null};
  const out = m => { stats.sent++; stats.bytesOut += JSON.stringify(m).length; send(m); };
  const now = () => (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
  let parts = null;   /* the pieces of the message being reassembled */

  function submit(action){
    if(status === "paused") return "the game is paused — " + (pausedWhy || "waiting for the device that holds the deck");
    if(status !== "ready") return "session is " + status;
    const why = legal(view, action, seat);
    if(why){ evt("refused", {reason: why, action, local: true}); return why; }
    if(inflight){ queued.push(action); return null; }
    inflight = {id: nextId++, action: sealed(action)};
    out({t: MSG.INTENT, id: inflight.id, seat, action: inflight.action});
    return null;
  }
  function pump(){
    if(inflight || !queued.length || status !== "ready") return;
    const a = queued.shift();
    const why = legal(view, a, seat);
    if(why){ evt("refused", {reason: why, action: a, local: true}); return pump(); }
    inflight = {id: nextId++, action: sealed(a)};
    out({t: MSG.INTENT, id: inflight.id, seat, action: inflight.action});
  }
  function requestResync(reason, force){
    stats.resyncs++; status = "resyncing";
    evt("resync-requested", {reason, have: seq, force: !!force});
    out({t: MSG.RESYNC, have: seq, seat, force: !!force});
  }
  /* apply one commit to the mirror; on distrust, ask for a repair */
  function applyCommit(c){
    const why = mir.commit(c);
    if(why === "gap"){ requestResync("sequence gap: at " + seq + ", received " + c.seq); return false; }
    if(why){
      stats.desyncs++;
      evt("desync", {reason: why, at: c.seq});
      requestResync(why + " at seq " + c.seq, true);
      return false;
    }
    seq = mir.seq(); view = mir.view(); hashes[seq] = c.h;
    stats.commits++;
    show(c.seat === seat ? "local" : "remote", c.action, c.seat);
    return true;
  }

  function receive(m){
    if(!m || typeof m !== "object") return;
    stats.recv++;
    switch(m.t){
      case MSG.WELCOME: {
        if(!m.accepted){ status = "refused"; evt("refused-by-host", {reason: m.reason}); return; }
        status = "handshaking";
        return;
      }
      case MSG.SNAPSHOT: {
        try {
          const v = W.decode(m.wire, {catalog});
          if(mir.load({seq: m.seq, view: v, h: m.h})) throw new Error("the snapshot does not match its fingerprint");
          view = mir.view(); seq = m.seq; hashes[seq] = m.h;
          /* A REFEREE THAT RESUMED FROM AN OLDER SAVE (H3's three-page drive:
             a judge saved at 83 while this phone had seen 100) replays from
             here: the fingerprints this phone kept for the lost timeline are
             not the game any more, and "verify this game" must not hold
             them against it */
          for(const k of Object.keys(hashes)) if(+k > m.seq) delete hashes[k];
          status = "ready"; pausedWhy = null; inflight = null;
          evt("snapshot-applied", {size: m.size});
          show("snapshot");
          pump();
        } catch(e){ status = "refused"; evt("snapshot-failed", {reason: String(e.message || e)}); }
        return;
      }
      case MSG.COMMIT: {
        if(m.id && inflight && inflight.id === m.id) inflight = null;
        if(status === "resyncing") return;
        if(m.seq <= seq) return;
        if(applyCommit(m)) pump();
        return;
      }
      case MSG.NACK: {
        stats.nacks++;
        if(inflight && inflight.id === m.id) inflight = null;
        evt("nacked", {reason: m.reason});
        pump();
        return;
      }
      case MSG.CATCHUP: {
        status = "ready";
        for(const c of m.commits || []){
          if(c.seq <= seq) continue;
          if(!applyCommit(c)) return;
        }
        evt("catchup-applied", {to: seq});
        pump();
        return;
      }
      case MSG.PART: {
        if(!parts || parts.id !== m.id) parts = {id: m.id, n: m.n, got: 0, s: new Array(m.n)};
        if(parts.s[m.i] == null){ parts.s[m.i] = String(m.s); parts.got++; }
        if(parts.got === parts.n){
          const whole = parts.s.join(""); parts = null;
          let msg; try { msg = JSON.parse(whole); } catch(_){ requestResync("a message arrived broken", true); return; }
          stats.recv--;
          receive(msg);
        }
        return;
      }
      case MSG.REVEAL: {
        revealed = {seedH: m.seedH, log: m.log || [], over: m.over || null, seq: m.seq};
        evt("revealed", {over: m.over});
        return;
      }
      case MSG.PING:  out({t: MSG.PONG, t0: m.t0}); return;
      case MSG.PONG:  if(m.t0 != null) stats.rtt = now() - m.t0; return;
    }
  }

  return {
    join(){
      status = "handshaking";
      out({t: MSG.HELLO, proto: PROTO, wireV: W.WIRE_V, seat, build, catalog: catalog ? W.catalogHash(catalog) : null});
    },
    submit, receive,
    tick(){ if(status === "ready") out({t: MSG.PING, t0: now()}); },
    resync(){ requestResync("requested by the app"); },
    /* the channel to the referee closed: nothing this phone holds can carry
       the game on, so it waits. `join` on the new channel resumes. */
    pause(why){ status = "paused"; pausedWhy = why || null; inflight = null; queued = []; evt("paused", {reason: why}); },
    reveal(){ return "the game is not over"; },
    revealed: () => revealed,
    hashes: () => ({...hashes}),
    state:    () => view,
    seq:      () => seq,
    seat:     () => seat,
    isHost:   () => false,
    isReferee: () => true,
    status:   () => status,
    hash:     () => (view ? W.hash(view) : null),
    snapshot: () => W.encode(view, {catalog}),
    stats:    () => ({...stats}),
    persist:  () => null,
    log:      () => null,
    full:     () => null,
    violations: () => []
  };
}

/* ---- judge mode (HIDDEN HANDS H3) ----------------------------------------
   A THIRD DEVICE HOLDS THE DECK. Neither player's phone hosts: the judge's
   device (a store-table judge's phone or tablet, or a server later) runs the
   SAME referee with BOTH seats remote, and each player's phone is a plain
   referee guest (`createSession({referee: true, host: false, seat})`), so
   BOTH phones are blind. The judge sends each seat its own view; its own
   screen shows the PUBLIC view (`seatView(state, -1)`: every hand and deck
   face down), because a judge who wants to look must go out of their way.

   It takes one `send(seat, m)` and `receive(seat, m)` — `seat` is the
   channel the frame rode, bound by the caller (hub.js) — so the transport is
   the caller's: PeerJS in the browser, a WebSocket on a server (`wsAdapter`).
   o: {state, reduce, legal, check, catalog, build, restore, send(seat, m),
       onState(publicView, info), onEvent(e)} */
function createJudgeSession(o){
  o = o || {};
  if(typeof o.reduce !== "function") throw new Error("net: a reduce(state, action, seat) is required");
  const onState = o.onState || (() => {});
  const onEvent = o.onEvent || (() => {});
  const send = o.send || (() => {});
  const PUBLIC = -1;
  const H = refereeHost({...o, remote: [0, 1], send: (s, m) => send(s, m),
    onEvent: e => onEvent({seq: H ? H.ref.seq() : 0, ...e}),
    onCommit: (r, bySeat) => { const last = H.ref.log().slice(-1)[0];
      onState(H.ref.view(PUBLIC), {seq: r.seq, seat: bySeat, source: "remote",
        /* the action as the PUBLIC may know it: slot handles for both seats */
        action: last ? R.redactAction(last.action, H.ref.state(), PUBLIC) : null}); }});
  return {
    receive: (seat, m) => H.receive(m, seat),
    tick(){ H.ping(0); H.ping(1); },
    reveal: extra => H.reveal(extra),
    state: () => H.ref.view(PUBLIC),        /* the judge's screen: the public view */
    full: () => H.ref.state(),
    seq: () => H.ref.seq(),
    log: () => H.ref.log(),
    over: () => H.ref.over(),
    stats: H.stats,
    persist: H.persist,
    violations: () => H.ref.violations(),
    isJudge: () => true
  };
}

/* The host's saved game: the full state on the wire format (catalog-interned)
   plus the sequence and log. */
const encodeSaved = (p, catalog) => ({v: W.WIRE_V, seq: p.seq, log: p.log, wire: W.encode(p.state, {catalog})});
const decodeSaved = (s, catalog) => {
  if(!s || s.v !== W.WIRE_V) throw new Error("net: a saved game from another wire version cannot resume");
  return {seq: s.seq, log: s.log || [], state: W.decode(s.wire, {catalog})};
};

/* ---- transports ------------------------------------------------------ */

/* Two ends of a wire, in memory. Everything crossing it is round-tripped
   through JSON, so a message that would not survive a real channel fails
   here too rather than in the field. `drop` and `delay` are what let the
   drills exercise packet loss and reconnect deliberately. */
function loopback(){
  const ends = {};
  const mk = name => {
    const e = {
      name, peer: null, session: null, drop: false, delay: false,
      held: [], log: [],
      send(m){
        const wire = JSON.parse(JSON.stringify(m));
        e.log.push(wire);
        if(e.drop) return;
        if(e.delay){ e.held.push(wire); return; }
        if(e.peer && e.peer.session) e.peer.session.receive(wire);
      },
      /* release anything held while `delay` was on, in order */
      flush(){
        const q = e.held; e.held = [];
        for(const m of q) if(e.peer && e.peer.session) e.peer.session.receive(m);
      }
    };
    return e;
  };
  ends.a = mk("a"); ends.b = mk("b");
  ends.a.peer = ends.b; ends.b.peer = ends.a;
  return ends;
}

/* Phase C's adapter, written now so the seam is proven rather than
   promised. Works with a browser WebSocket or any object with the same
   three members.

   HIDDEN HANDS H3 PUT THE REFEREE BEHIND IT. Three ways to use one socket:
     attach(session)  a phone's net session on a bare socket (the original);
     handle()         a phone's TABLE on a socket: the same shape room.js's
                      `open` resolves with ({send, listen, first, close,
                      status}), so TableRoom/TableBoard run unchanged on a
                      WebSocket to a server instead of a PeerJS channel;
     accept(hub)      the SERVER's end: hands the socket to hub.js's
                      `connect` as one more channel, and returns the link.
   A socket here is anything with `send(string)` and either
   `addEventListener` (browser, Deno, Cloudflare Workers' WebSocketPair) or
   `on*` handlers. Nothing in it names a runtime: tools/serverrun.js drives
   `accept` inside a context with no window, document, require or process. */
function wsAdapter(socket){
  const open = () => socket.readyState === 1 || socket.readyState == null;
  const send = m => { if(open()) socket.send(JSON.stringify(m)); };
  const on = (ev, fn) => {
    if(typeof socket.addEventListener === "function") socket.addEventListener(ev, fn);
    else { const prev = socket["on" + ev]; socket["on" + ev] = e => { if(prev) prev(e); fn(e); }; }
  };
  const parse = ev => { try { const d = ev && ev.data !== undefined ? ev.data : ev; return JSON.parse(typeof d === "string" ? d : String(d)); } catch(_){ return null; } };
  return {
    send,
    attach(session){
      on("message", ev => { const m = parse(ev); if(m) session.receive(m); });
      return session;
    },
    handle(){
      let sink = null, backlog = [], status = open() ? "connected" : "connecting", onClose = null;
      on("message", ev => { const m = parse(ev); if(!m) return; if(sink) sink(m); else backlog.push(m); });
      on("open", () => { status = "connected"; });
      on("close", () => { if(status !== "closed"){ status = "closed"; if(onClose) onClose(); } });
      return {
        send,
        listen(fn){ sink = fn || null; if(sink && backlog.length){ const q = backlog; backlog = []; q.forEach(m => sink(m)); } },
        /* the first frame, without consuming it (room.js's `first`). NO
           TIMEOUT here — this module runs no timers (test/net.test.js); a
           caller that will not wait forever races it with its own. */
        first(){
          return new Promise(res => {
            if(backlog.length) return res(backlog[0]);
            const prev = sink; let done = false;
            sink = m => { backlog.push(m); if(!done){ done = true; sink = prev; res(m); } };
          });
        },
        onClose(fn){ onClose = fn; },
        close(){ status = "closed"; try { socket.close(); } catch(_){} },
        status: () => status
      };
    },
    accept(hub){
      const link = hub.connect({send, close: () => { try { socket.close(); } catch(_){} }});
      on("message", ev => { const m = parse(ev); if(m) link.receive(m); });
      const gone = () => link.closed();
      on("close", gone); on("error", gone);
      return link;
    }
  };
}

/* ---- the audit (M13 S4, SERVER-LEAN.md "Reveal") -------------------------------------------------------------
   After the end each seat opens its deck seed (lobby `deckr`); with both open, EITHER phone rebuilds the WHOLE
   game (the lobby's `matchSpec(lob, {deckSeeds})`, the caller builds and deals it: `o.truth`) and replays the
   commit log through the reducer. Each commit must (1) step the truth — an action naming a card its seat did not
   hold, or a step the rules refuse, fails here even though the foe's copy could not tell — and (2) carry the hash
   both lean copies agreed on: `h` === hash(common(leanCopy(truth, seat))). A false reveal (`rv` naming a card that
   was not there) passes both copies (the foe's copy believes it) and parts from the truth at that commit. Then the
   log must END the game, and (`o.mine`) the auditing seat's own copy must be the truth's lean copy, levelled.
   o: {truth, log, reduce, common, leanCopy, hash, clock (the lobby's options: the log's seconds are folded with its moves, so LAST LIGHT and a
   clock's ending come out as they did at the table), level?, unpack?, mine?: {seat, state}}
   `o.chain` {fold, want} (a RECORD, S5): the commits carry no `h`; each step's hash folds into a chain that must
   end equal to `want` — the record's (lobby.js `leanRecord`) — so a false reveal fails at the end, unplaced.
   -> {ok, steps, truth} | {ok: false, at: seq, seat: actor, why} */
function auditLean(o){
  const unpack = o.unpack || (a => a), H = o.hash, lc = o.leanCopy, common = o.common;
  let g = o.truth, steps = 0, k = null;
  const hOf = () => agreed(common, lc(g, 0), k);
  if(!g || !g.sides) return {ok: false, at: 0, seat: null, why: "no match to replay"};
  k = K.openClock(g, o.clock || {});
  const BK = o.back || null; let L = BK ? BK.newLine(g, k) : null;   /* a table where a move may be taken back (engine/back.js) */
  let last = 0, chain = "";
  /* with a chain, what each move came to: where two phones' games part, and who waited on whom (server/referee.js `verdict`) */
  const trail = [{c: "", on: k.now ? k.now.seat : null}];
  for(const c of (o.log || [])){
    if(!c || c.seq !== last + 1) return {ok: false, at: c ? c.seq : last + 1, seat: c ? c.seat : null, why: "the log skips from " + last + " to " + (c ? c.seq : "?")};
    if(g.over) return {ok: false, at: c.seq, seat: c.seat, why: "the log runs past the game's end"};
    const a = unpack(c.action), no = BK && BK.isBack(a) ? BK.mayBack(L, c.seat, a) : null;
    const r = no ? {error: no} : BK && BK.isBack(a) ? BK.at(L, a.to) : timed(g, k, entryOf({...c, action: a}), o.reduce, true);
    if(r.error) return {ok: false, at: c.seq, seat: c.seat, why: "the rules refuse it on the whole game: " + r.error};
    g = r.state; k = r.clock; steps++; last = c.seq; if(BK) L = BK.entry(L, {...c, action: a}, g, k);
    if(o.chain){ chain = o.chain.fold(chain, hOf()); trail.push({c: chain, on: k.now ? k.now.seat : null}); }
    else if(c.h && c.h !== hOf()) return {ok: false, at: c.seq, seat: c.seat, why: "the whole game parts from what both copies agreed"};
  }
  if(o.chain && chain !== o.chain.want) return {ok: false, at: last, seat: null, why: "the whole game parts from what both copies agreed (the record's chain)"};
  /* A(3), v7.94: an honest log of a game that stopped in the middle (every step legal, its chain its own) says so — still not ok */
  if(!g.over) return {ok: false, unfinished: true, at: last, seat: null, why: "the log stops before the game's end", trail};
  if(o.mine){
    const lv = o.level || (x => x), m = o.mine;
    if(H(lv(m.state, 0)) !== H(lv(lc(g, m.seat), 0))) return {ok: false, at: last, seat: null, why: "this phone's own copy parts from the whole game"};
  }
  return {ok: true, steps, truth: g, trail};
}

/* THE DISPUTE REPLAYER (M13 S5): auditLean on a RECORD (lobby.js `leanRecord`) — what the server runs when two
   phones' records disagree or a spot check draws the game. Everything it needs comes from the record and the card
   data; the record is untrusted, so a malformed one fails here rather than throwing.
   d: {L (lobby.js), deal(spec) -> the whole game's state, reduce, common, leanCopy, hash, maxSteps?,
       commits?: {seedC, deckCs, pks?} — the server's OWN copy of the lobby's commitments (it relayed them): a record naming
       others fails, since a record alone could carry a whole forged game with commitments to match}
   -> {ok, steps, truth} | {ok: false, at, seat, why} */
function auditRecord(rec, d){
  const fail = why => ({ok: false, at: 0, seat: null, why});
  let spec = null;
  if(rec && rec.rec !== d.L.RECORD_V) return fail("the record was written by another version of the game");
  try { spec = d.L.recordSpec(rec); } catch(e){ spec = null; }
  if(!spec) return fail("the record does not rebuild a match");
  if(d.commits && (d.commits.seedC !== rec.seedC || !Array.isArray(d.commits.deckCs) || d.commits.deckCs[0] !== rec.deckCs[0] || d.commits.deckCs[1] !== rec.deckCs[1]))
    return fail("the record's commitments are not the ones this match made");
  if(d.commits && Array.isArray(d.commits.pks) && JSON.stringify(d.commits.pks) !== JSON.stringify(rec.pks)) return fail("the record's keys are not the ones this match was played with");
  if(rec.log.length > (d.maxSteps || 20000)) return fail("the record's log is longer than any game");
  let g;
  try { g = d.deal(spec); } catch(e){ return fail("the record's match could not be dealt: " + (e && e.message || e)); }
  const log = [];
  for(let i = 0; i < rec.log.length; i++){
    const x = rec.log[i];
    if(!Array.isArray(x) || !(x[0] === 0 || x[0] === 1) || !x[1] || typeof x[1] !== "object" || x.length > 4 ||
      (x.length > 2 && !(Number.isInteger(x[2]) && x[2] >= (x.length > 3 ? 0 : 1) && x[2] <= LONGEST)) || (x.length > 3 && x[3] !== 1)) return {ok: false, at: i + 1, seat: null, why: "the record's log is malformed"};
    log.push({seq: i + 1, seat: x[0], action: x[1], s: x[2], d: x[3]});
  }
  try {
    return auditLean({truth: {...g, lean: true}, log, reduce: d.reduce, common: d.common, leanCopy: d.leanCopy, hash: d.hash, clock: d.L.clockOf(spec.rules), back: d.back && spec.rules && spec.rules.back ? d.back : null,
      chain: {fold: d.L.chainStep, want: rec.chain}});
  } catch(e){ return fail("the replay could not run: " + (e && e.message || e)); }
}

/* WebRTC is not adapted here on purpose: the channel comes from a CDN
   library (Trystero, PeerJS) whose API this module must not depend on.
   The adapter is three lines at the call site —

     const s = DawnNet.createSession({..., send: m => channel.send(m)});
     channel.onmessage = m => s.receive(m);

   — and it belongs in the page that loaded the library, not in here. */

return {PROTO, MSG, JOURNAL, CHUNK, createSession, createJudgeSession, auditLean, auditRecord, loopback, wsAdapter, encodeSaved, decodeSaved};
});
