/* ============================================================
   Dawnblade engine — net.js: TWO PHONES, ONE GAME

   The session each phone runs beside its own copy of the game: what it sends, what it believes, how it
   catches up, and how a finished game is checked. A friends' game, a Pub game and a ranked game are all
   this one protocol (docs/MULTIPLAYER.md). Three older ones stood here until v9.91: a lockstep, a host
   who refereed, and a judge on a third device (docs/REFEREED.md; HIDDEN-HANDS.md has the reasons).

   THE TRANSPORT IS NOT NAMED. This module takes a `send` function and has a `receive` method; that is the
   whole contract. PeerJS (engine/room.js) and the sealed second pipe (engine/pipe.js) both stand behind
   it, the drills put two sessions together in memory, and no library can break it by changing its API.
   It assumes order: a gap is a dead channel, and the log is asked for.

   WHY THERE IS A SEQUENCER. Both phones step the same reducer over the same ordered log, which needs a
   TOTAL ORDER on actions. Priority is nearly that lock by itself: at most one seat may act at a time.
   Nearly: CR 7.3.2 makes declaring defenders a free, simultaneous game-state action and CR 7.3.3 gives
   the turn-player a priority window in that same step, so there both seats can act at the same instant.
   So one phone (the host) gives each action its number, and nothing else: both verify every outcome.

   NO PREDICTION. A phone waits for the commit before it shows its own move. Guessing would save a tenth
   of a second in a turn-based game and cost a rollback.

   NO TIMERS. Nothing here calls setInterval: the app calls `tick()`, which keeps the module testable and
   keeps a backgrounded phone from being declared dead by its own code.

   EACH SEAT STEPS ITS OWN LEAN COPY (M13 S3c). Nobody holds the full state: a seat's own side is whole, the foe's hidden
   zones are placeholders (view.js `mask`), and a card's identity crosses only in an action's `rv` the moment the
   step turns it public — each OWNER stamps its own cards (`o.stamp` = judge.ownReveals). The round trips:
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
   o: {seat, host, state (this phone's own dealt copy), reduce, legal, seal, send(m), onState(state, info), onEvent(e), catalog, build,
      save(), restore: {log, out, next, began, head}, stamp(state, action, seat) -> rv[], common(state)
      -> object, clock: {match, rope, cup} (the lobby's), heads, back, wall() -> ms (drills), rests (a friends' table: `rest`),
      pack(action) / unpack(action) (slim the rv cards for the wire; identity by default)}
      `seal` (judge.seal, v7.20): what this phone SENDS of an action it has already stepped on its own copy
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory(require("./wire.js"), require("./clock.js"));
  else root.DawnNet = factory(root.DawnWire, root.DawnClock);
})(typeof self!=="undefined" ? self : this, function(W, K){

const PROTO = W.PROTO;

/* Message types. Kept short because every one of them crosses a phone
   network, and flat because a discriminated union is all this needs. */
const MSG = {
  HELLO:    "hello",     /* guest -> host: I would like to play            */
  WELCOME:  "welcome",   /* host -> guest: accepted (or refused, and why)  */
  INTENT:   "intent",    /* guest -> host: I would like to do this         */
  COMMIT:   "commit",    /* host -> guest: this happened, at this sequence */
  NACK:     "nack",      /* host -> guest: refused, and why                */
  RESYNC:   "resync",    /* guest -> host: I am at N, catch me up          */
  CATCHUP:  "catchup",   /* here are the commits you missed                */
  PART:     "part",      /* one piece of a message too big for one frame   */
  PROPOSE:  "propose",   /* host -> guest: my action; stamp your cards it turns public */
  NEED:     "need",      /* host, restored and behind -> guest: the moves I lost */
  ANSWER:   "answer",    /* guest -> host: the cards of mine it turns public (maybe none) */
  HEAD:     "head",      /* both ways: my signature on the game as it stands after move n */
  PING:     "ping",
  PONG:     "pong"
};

/* THE LARGEST FRAME A SESSION SENDS. test/table.test.js pins 16KB
   as what a WebRTC data channel carries reliably (a 97KB message was once
   dropped with no error), so a bigger one (a long log) is sent in PARTs of
   this many characters and reassembled. */
const CHUNK = 12000;

const LONGEST = 86400, DRIFT = 5;                 /* seconds: the most one entry may claim; the gap between two phones worth a note */
const secsOf = s => Number.isInteger(s) && s > 0 ? Math.min(s, LONGEST) : 0;
const entryOf = c => c.d ? [c.seat, c.action, secsOf(c.s), 1] : [c.seat, c.action, secsOf(c.s)];
/* one entry onto a game played to a clock: refused when the clock says it could not have been played (clock.js `late`), here and in the replay alike.
   `whole`: no card is hidden from this copy */
const timed = (g, k, e, reduce, whole) => { const why = K.late(k, e, g, whole); return why ? {error: "out of time: " + why} : K.playEntry(g, k, e, reduce); };
/* what both copies agree on after a move: the board both can see, and the clock */
const agreed = (common, g, clock) => W.hash({g: common(g), k: clock});
function createSession(o){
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

return {PROTO, MSG, CHUNK, createSession, auditLean, auditRecord};
});
