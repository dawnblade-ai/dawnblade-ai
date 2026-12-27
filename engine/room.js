/* ============================================================
   Dawnblade engine — room.js (Phase B step 7, the transport)

   A TABLE NUMBER, AND TWO PHONES AT IT.

   `net.js` deliberately names no transport: it takes a `send` and exposes
   a `receive`, so the session logic can be drilled over an in-memory
   loopback. This module is the other half — the actual pipe — and it is
   the only file in the engine that knows a network exists.

   ---- WHY PEERJS AND NOT A WEBSOCKET ----------------------------------

   GitHub Pages serves static files. There is no origin server to
   terminate a WebSocket, so `ws://` is not a library choice, it is a
   backend to build, pay for and keep awake — Phase C's job.

   WebRTC needs a signalling rendezvous, but only to introduce the peers;
   once the DataChannel is up the traffic is phone-to-phone. PeerJS ships
   a **UMD build**, so it loads with a plain `<script src>` and no build
   step, and it runs a free public rendezvous. Trystero is the other
   obvious candidate and is ESM-only, which would mean `type="module"`
   and no `file://`.

   THE TABLE NUMBER FALLS OUT OF PEERJS'S MODEL RATHER THAN BEING BOLTED
   ON. A PeerJS peer may claim a chosen id; so the host claims the id
   derived from the table code and the guest dials it. "This table is
   taken" and "there is nobody at that table" are then real answers from
   the rendezvous rather than states we have to invent.

   ---- THE ID MUST BE NAMESPACED ---------------------------------------

   The public rendezvous is shared with every other PeerJS app in the
   world. An unqualified id of "42" would collide with a stranger's
   project, and the failure would look like a Dawnblade bug. So the id is
   `dawnblade-v1-<CODE>`, and the version segment means a future
   protocol change cannot connect to an old client at the same table.

   ---- THE CODE IS THE SEED --------------------------------------------

   rng.js: "Phase B wants both peers to derive the same seed from the same
   room code without exchanging it." The table code is therefore the match
   seed, which makes a game reproducible from the code alone.

   ---- LOADED LAZILY, ON PURPOSE ---------------------------------------

   The library is fetched when somebody asks for a table, not on page
   load. Three reasons: the solo trainer is the common case and should not
   pay for a CDN round trip; a `file://` page still runs everything except
   this one feature; and a rendezvous that is down degrades to a clear
   message on one screen instead of a broken app.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory();
  else root.DawnRoom = factory();
})(typeof self!=="undefined" ? self : this, function(){

/* Bumping this makes old clients unable to sit at a new client's table,
   which is what you want the moment the wire format or the action set
   changes. It is the same discipline as DATA_VER keying the card cache. */
const ROOM_V = "v1";
const NS = "dawnblade-" + ROOM_V + "-";

const LIB_URL = "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js";

/* No I, L, O, 0 or 1. A table code is read off one phone and typed into
   another, usually across a table in bad light, so the alphabet matters
   more than the entropy: 31^4 is 923,521 tables, which is plenty for
   friend play, and every character is unambiguous when spoken aloud. */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LEN = 4;
/* the first wait before a dropped table claims its code again, and the PeerJS errors that mean only "the rendezvous is gone" */
const RECLAIM_MS = 500, RELAY_LOST = ["network", "server-error", "socket-error", "socket-closed", "disconnected", "unavailable-id"];

function makeCode(rnd){
  const r = rnd || (() => Math.random());
  let out = "";
  for(let i = 0; i < CODE_LEN; i++) out += ALPHABET[Math.floor(r() * ALPHABET.length) % ALPHABET.length];
  return out;
}

/* Forgiving about how it was typed, strict about what it is. Lowercase,
   spaces and dashes are all fine; anything outside the alphabet is
   dropped, and `isValid` then catches a code that was mistyped into
   something too short rather than silently dialling a different table. */
function normalize(code){
  return String(code == null ? "" : code).toUpperCase()
    .split("").filter(c => ALPHABET.indexOf(c) >= 0).join("").slice(0, CODE_LEN);
}
const isValid = code => normalize(code).length === CODE_LEN;
const peerIdFor = code => NS + normalize(code);
/* M13 S5c: a LEAN RANKED table's rendezvous — the server table's code (6 characters, its own alphabet), in a namespace of its own so it can never
   meet a friend's 4-character room. Seat 0 (the lean host) claims it; seat 1 dials it. */
const leanIdFor = code => NS + "rk-" + String(code == null ? "" : code).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);

/* ---- loading the library --------------------------------------------
   Injected once and memoized, so opening a second table costs nothing.
   Rejects rather than hanging: a phone on a captive-portal wifi will
   otherwise sit on "connecting…" forever. */
let libPromise = null;
function loadLib(o){
  o = o || {};
  const url = o.url || LIB_URL;
  const doc = o.document || (typeof document !== "undefined" ? document : null);
  if(o.Peer) return Promise.resolve(o.Peer);
  if(typeof window !== "undefined" && window.Peer) return Promise.resolve(window.Peer);
  if(!doc) return Promise.reject(new Error("ROOM-NO-DOM: no document to load the transport into"));
  if(libPromise) return libPromise;
  libPromise = new Promise((resolve, reject) => {
    const el = doc.createElement("script");
    el.src = url; el.async = true;
    el.onload = () => window.Peer
      ? resolve(window.Peer)
      : reject(new Error("ROOM-LIB: the transport loaded but exposed no Peer"));
    /* The honest message. From file:// or with no network this is where
       we land, and "check your connection" beats a silent spinner. */
    el.onerror = () => { libPromise = null; reject(new Error("ROOM-LIB: could not load the transport — check the connection")); };
    doc.head.appendChild(el);
  });
  return libPromise;
}

/* ---- the line that calls back (B2, v9.25) ----------------------------
   A GAME SURVIVES A PHONE CALL. Once a game is dealt the session hands the channel two secrets both phones know and nobody else does,
   `hold({mine, theirs})`, and from then on the line is KEPT: whoever loses the other calls again by itself until the table is closed.
     - The guest dials, 1 s apart at first, then 2, then 4, for as long as its page lives. The host keeps the rendezvous id claimed; a
       host whose page was killed claims it with the `token` it first used, so the rendezvous knows it for the same phone.
     - ONLY THE OTHER PHONE GETS BACK IN. The code is four letters and was sent in a message, so the first frame on a new line is
       {line: <secret>}, each way, inside the encrypted channel (never in the dial, which the rendezvous reads). A caller without it is
       turned away; the right one REPLACES a line that still looks open, because a sleeping phone's end never says it closed.
     - SILENCE IS MEASURED, NEVER ASSUMED. Each end asks {line: "?"} every BEAT_MS and answers {line: "!"}. No word for QUIET_MS while this
       page was awake means the line is dead. A page that itself slept (its own timer came late) asks first and gives the other WAKE_MS.
     - {line: "bye"} on the way out saves the other phone that wait.
   BEFORE THE DEAL (v9.50) the line is not kept, but it is listened to, where the caller asks for it (`o.still`, ms): the same ? and !, which every build since v9.25 answers, and no word for that long while
   this page was awake means the friend is gone. A phone whose battery died at the throw used to hold the other one there for ever. {line: "full"} is the host's word to
   a phone that calls at a table where somebody sits: status "full", and nothing more is said to it.
   Status: connected | reconnecting | closed. `wake()` is the page's: it came back to the front, or the network did.

   ---- the second pipe (B2b, v9.26) ------------------------------------
   Two networks that cannot reach each other never get a direct line. `o.pipe(secret)` answers a Peer of the same shape over the server's
   broadcast channel (engine/pipe.js), `o.key` is the secret the friend's link carried. The direct line gets its try first:
     - THE GUEST calls direct for FIRST_MS, then over the pipe, then direct once more. A line lost later is called both ways in turn, the way
       that last worked first.
     - THE HOST keeps both doors open while nobody sits across from it. A line counts once the other phone has SPOKEN on it, because a direct
       line may open at the very moment its caller has given it up.
     - Once a game is dealt the pipe's secret is made from the lobby's own (`hold`), and the friend moves the line over to it at once, so the link's key opens
       nothing after that.
   Without a key, or where a page cannot seal, everything here is as it was: the direct line only. */
const BEAT_MS = 4000, QUIET_MS = 13000, WAKE_MS = 3000, DIAL_MS = 1000, DIAL_CAP = 4000, HELLO_MS = 8000, FIRST_MS = 8000, PIPE_MS = 20000;

/* ---- the table -------------------------------------------------------
   `open` resolves once there is a live channel to the other phone, which
   is the moment net.js can be handed its `send`. Everything before that
   is reported through `onStatus` so the screen can say what it is doing.

     open({code, host:true})     claim the table and wait (`waits: true`: go on waiting if the friend leaves before a game is dealt)
     open({code, host:false})    sit down at an existing one

   Returns {send, close, code, status}. `send` takes a plain object; the
   channel is configured RELIABLE and ORDERED because net.js treats a
   sequence gap as a dead channel rather than reassembling it. */
function open(o){
  o = o || {};
  /* `o.id`: a caller-chosen peer id (a lean RANKED table's, derived from the server table's code — session.js `leanPeerId`); `code` is then
     only the label the channel answers. Without it the id is this module's own namespaced 4-character table code. */
  const code = o.id ? String(o.code == null ? "" : o.code) : normalize(o.code);
  const pid = o.id ? String(o.id) : peerIdFor(code);
  const host = !!o.host;
  const onStatus  = o.onStatus  || (() => {});
  const onClose   = o.onClose   || (() => {});

  if(!o.id && !isValid(code)) return Promise.reject(new Error("ROOM-CODE: a table code is " + CODE_LEN + " characters"));

  const T = {beat: BEAT_MS, quiet: QUIET_MS, wake: WAKE_MS, dial: DIAL_MS, cap: DIAL_CAP, hello: HELLO_MS, first: FIRST_MS, pipe: PIPE_MS, ...(o.tune || {})};
  let keep = o.keep || null, Lib = null, beatT = null, dialT = null, helloT = null, heard = 0, asked = 0, beats = false, gap = T.dial, calling = null;
  const peerOpts = o.token || o.peerOpts ? {...(o.peerOpts || {}), ...(o.token ? {token: o.token} : {})} : undefined;
  let peer = null, conn = null, stillT = null, status = "loading", closed = false, claimed = false, again = null, wait = RECLAIM_MS;
  const set = (s, detail) => { status = s; onStatus(s, detail); };
  /* the second pipe: P2 is the constructor for the secret of the moment; `doors` the host's pipes that stand open, the last one the newest */
  const pipeFor = secret => o.pipe && secret ? o.pipe(secret) : null, shared = k => [k.mine, k.theirs].sort().join("|");
  let P2 = pipeFor(keep ? shared(keep) : o.key), doors = [], viaPipe = false, ways = 0, greet = null, watch = null, leaving = null;
  const shutDoors = but => { doors = doors.filter(d => { if(but && d === but) return true; d.destroy(); return false; }); };
  const left = () => { const p = leaving; leaving = null; if(p) p.destroy(); };   /* the pipe a guest is moving away from */
  /* a pipe's door for the host, once per secret; `greet` hears whoever comes in by either way */
  const openDoor = () => {
    if(closed || !host || !P2 || doors.some(d => d.key === P2)) return null;
    const d = new P2(pid); d.key = P2; doors.push(d);
    d.on("connection", c => { if(keep) caller(c); else if(greet) greet(c); else c.close(); }); d.on("error", () => {}); if(watch) watch(d); return d;
  };

  /* THE HOST GOES AWAY TO SEND THE LINK (v9.23). An iPhone suspends the page while the player is in Messages, the rendezvous drops its id, and
     PeerJS says so twice: an `error`, then `disconnected`. That was a dead table: the link in the friend's hand reached nobody. A table claimed
     once is claimed again, under the same code, for as long as its page lives; and a link already open between two phones does not need the
     rendezvous at all, so losing it is no news to either of them. */
  const outlives = t => !!keep || claimed && RELAY_LOST.indexOf(t) >= 0 && ((host && peer && typeof peer.reconnect === "function") || !!(conn && conn.open));
  const reclaim = () => {
    if(closed || !host || !claimed || !peer || typeof peer.reconnect !== "function") return;
    clearTimeout(again);
    again = setTimeout(() => { if(closed) return; if(keep && peer.destroyed) return claim();
      try { peer.reconnect(); } catch(_){ /* destroyed, or already back */ } }, wait);
    wait = Math.min(wait * 2, 8000);
  };

  /* THE SINK IS REPLACEABLE, AND IT BUFFERS UNTIL SOMEBODY LISTENS.
     The channel opens before the caller has a net.js session to feed —
     the session cannot exist until there is a `send` to build it with, so
     the ordering is unavoidable. Anything that arrives in that gap is
     held and flushed on `listen`, rather than being dropped into a
     handler that is not there yet. A dropped handshake would strand the
     guest on "connecting" with no error to show. */
  let sink = o.onMessage || null;
  let backlog = [];
  const deliver = m => { if(sink) sink(m); else backlog.push(m); };

  const hear = (c, d) => { if(c !== conn) return; let m; try { m = typeof d === "string" ? JSON.parse(d) : d; } catch(_){ return; /* not ours */ }
    if(m && m.line) return lineWord(m.line); heard = Date.now(); asked = 0; deliver(m); };
  const attach = c => {
    conn = c; viaPipe = !!c.pipe; listenIn();
    if(host && (keep || !o.waits)) shutDoors(c.pipe ? c.peer : null);   /* a table that waits keeps both doors until the deal (`hold`) */
    c.on("data", d => hear(c, d));
    c.on("close", () => { if(closed || c !== conn) return;
      if(leaving){ conn = null; return; }   /* the host is on the new channel already, and let the old one go first */
      if(keep) return lost(); if(host && o.waits) return standBy(); set("closed", "the other phone left the table"); onClose(); });
    c.on("error", e => { if(c !== conn) return; if(keep) return lost(); if(host && o.waits) return standBy(); set("error", String((e && e.message) || e)); });
  };

  /* BEFORE THE DEAL A FRIEND MAY GO AWAY AND COME BACK (B6a, `o.waits`): they read the table's rules and choose a hero with the line already up. The table
     stands: the host waits at the same door under the same code, and whoever comes next is a new friend (ui/session.js starts the lobby afresh) */
  function standBy(){ const c = conn; conn = null; drop(c); shutDoors(); backlog = []; openDoor(); set("waiting", code); }

  /* the line before a deal: is anybody still there? */
  function listenIn(){
    clearInterval(stillT); stillT = null; if(!o.still || keep) return;
    let at = heard = Date.now();
    stillT = setInterval(() => {
      if(closed || keep || !conn){ clearInterval(stillT); stillT = null; return; }
      const now = Date.now(), slept = now - at > T.beat * 2; at = now; if(slept) heard = now;   /* this page slept: the other one gets the whole time again */
      if(conn.pipe || !conn.open) return;                                                       /* the pipe hears its own silences */
      if(now - heard > o.still){ if(host && o.waits) return standBy(); const c = conn; conn = null; drop(c); set("closed", "the other phone went quiet"); return onClose(); }
      word("?");
    }, T.beat); if(stillT.unref) stillT.unref();
  }

  /* ---- the kept line ---- */
  const drop = c => { if(c) try { c.close(); } catch(_){} };
  const goodbye = () => { if(conn && conn.leave) conn.leave(); else word("bye"); };   /* a pipe has its own, sealed beforehand */
  /* somebody sits here already: said to whoever calls, and time for the word to cross */
  const full = c => { try { c.send({line: "full"}); } catch(_){} setTimeout(() => drop(c), 300); };
  const word = w => { if(conn && conn.open) try { conn.send({line: w}); } catch(_){} };
  function lineWord(w){
    if(w === "bye"){ if(keep) lost(); else if(host && o.waits && conn) standBy(); return; }   /* a friend who closed the page while reading the rules (J333) */
    if(w === "full"){ if(host || keep || !conn) return; const c = conn; conn = null; drop(c); return set("full", code); }
    heard = Date.now(); asked = 0;
    if(w === "?"){ beats = true; word("!"); } else if(w === "!") beats = true;
  }
  /* the other phone is gone, for now: the host waits at its door, the guest calls */
  function lost(){
    const c = conn; conn = null; beats = false; asked = 0; drop(c); shutDoors(); left();   /* a fresh door: the old one's socket may have died with the line */
    if(closed) return;
    if(status !== "reconnecting") set("reconnecting");
    if(host) hostUp(); else redial(0);
  }
  /* a line proved to be the other phone's */
  function adopt(c){
    if(closed) return drop(c);
    const was = conn; attach(c); if(was && was !== c) drop(was); left();
    clearTimeout(dialT); clearTimeout(helloT); dialT = helloT = null; calling = null; gap = T.dial; ways = 0; wait = RECLAIM_MS; heard = Date.now(); asked = 0; beats = true;   /* both have just spoken on it */
    if(host && c.pipe) openDoor();
    set("connected");
  }
  function beat(){
    if(closed) return;
    const now = Date.now(); if(now - beat.at > T.beat * 2) return wake();   /* this page slept; wake() reads for how long */
    beat.at = now;
    if(!(conn && conn.open)){ if(status === "connected") lost(); return; }
    if(asked ? now - asked > T.wake : !conn.pipe && beats && now - heard > T.quiet) return lost();
    if(!conn.pipe) word("?");   /* the pipe hears its own silences, more slowly: every message there is counted */
  }
  function wake(){
    /* the host was in Messages, sending the link: the socket its door stood on may be dead, and nothing says so */
    if(!closed && !keep && host && P2 && !(conn && conn.open) && !doors.some(d => d.busy())){ shutDoors(); openDoor(); }
    if(closed || !keep) return;
    const long = Date.now() - beat.at > T.quiet;
    beat.at = Date.now(); gap = T.dial;
    if(conn && conn.open){ if(!asked){ asked = beats ? Date.now() : 0; word("?"); if(asked) setTimeout(() => { if(asked && Date.now() - asked >= T.wake && !closed) lost(); }, T.wake + 20); } return; }
    if(status === "connected") return lost();
    /* a socket that slept with the page may be dead and not know it: let it go and claim the id afresh */
    if(host){ if(long) shutDoors(); wait = RECLAIM_MS; if(long && peer && !peer.destroyed && !peer.disconnected && peer.disconnect) try { peer.disconnect(); } catch(_){} hostUp(); } else if(!calling) redial(0);
  }
  /* the guest's call: a new Peer each time (a phone that slept has a dead one). With a pipe each way is tried in turn, and only a round of both waits */
  function redial(ms, move){
    if(closed || host) return;
    clearTimeout(dialT); dialT = setTimeout(() => {
      if(closed || (conn && conn.open && !move)) return;
      if(move) leaving = peer; else try { if(peer) peer.destroy(); } catch(_){}
      const two = !!P2 && (viaPipe || !Lib), p = peer = two ? new P2() : new Lib(undefined, o.peerOpts || undefined); let done = false;
      calling = p;
      const fail = () => { if(done || closed) return; done = true; if(p !== peer) return; clearTimeout(helloT); calling = null;
        if(move){ p.destroy(); if(!(conn && conn.open)) return lost(); peer = leaving; leaving = null; return; }   /* the line in use is as good as it was */
        if(P2 && Lib){ viaPipe = !two; if(++ways % 2) return redial(0); }
        const w = gap; gap = Math.min(gap * 2, T.cap); redial(w); };
      clearTimeout(helloT); helloT = setTimeout(fail, two ? T.pipe : T.hello);
      p.on("error", fail);
      p.on("open", () => {
        if(done || closed || p !== peer) return;
        const c = p.connect(pid, {reliable: true, serialization: "json"}); if(!c) return fail();
        prove(c, () => { if(done || p !== peer) return drop(c); done = true; adopt(c); }, fail);
      });
    }, ms);
  }
  /* say our secret, hear theirs: {yes} once, or {no}. The host answers only a caller that already proved itself */
  function prove(c, yes, no){
    let told = false; const end = f => { if(!told){ told = true; f(); } };
    if(!host){ const say = () => { try { c.send({line: keep.mine}); } catch(_){} }; if(c.open) say(); else c.on("open", say); }
    c.on("data", d => { if(told) return; let m; try { m = typeof d === "string" ? JSON.parse(d) : d; } catch(_){ m = null; }
      if(!m || !m.line || m.line !== keep.theirs) return end(() => { if(host && m && !m.line) full(c); else drop(c); no(); });
      if(host) try { c.send({line: keep.mine}); } catch(_){}
      end(yes); });
    c.on("close", () => end(no)); c.on("error", () => end(no));
  }
  /* the host's door: the id claimed, one listener on it */
  function hostUp(){
    if(closed || !host) return;
    openDoor(); if(!Lib) return;
    if(peer && !peer.destroyed){ if(peer.disconnected) reclaim(); return; }
    clearTimeout(again); again = setTimeout(() => { if(!closed) claim(); }, peer ? wait : 0);
  }
  function claim(){
    const p = peer = new Lib(pid, peerOpts); claimed = true;   /* the rendezvous says nothing at all to a phone it still knows by its token */
    p.on("disconnected", () => { if(p === peer) reclaim(); });   /* PeerJS says so after every refusal too */
    p.on("error", () => {});
    p.on("open", () => { if(p === peer) wait = RECLAIM_MS; });
    p.on("connection", caller);
  }
  function caller(c){
    const late = setTimeout(() => { if(c !== conn) drop(c); }, T.hello);
    prove(c, () => { clearTimeout(late); adopt(c); }, () => clearTimeout(late));
  }
  function hold(k){
    if(closed) return;
    if(host && o.waits) shutDoors(conn && conn.pipe ? conn.peer : null);
    keep = k; P2 = pipeFor(shared(k)); if(host && !(conn && !conn.pipe)) openDoor();   /* over a pipe: the door the friend comes back to stands beside the one in use */
    if(!host && P2 && conn && conn.open && conn.pipe) redial(0, true);
    beat.at = Date.now(); clearInterval(beatT); beatT = setInterval(beat, T.beat); if(beatT.unref) beatT.unref();
    if(status === "closed" || status === "error") lost(); else { heard = beat.at; word("?"); }   /* asked at once: a phone may sleep before the first beat */
  }

  set("loading");
  /* a network that blocks PeerJS's own file may still let the pipe through */
  return loadLib(o).catch(e => { if(P2) return null; throw e; }).then(Peer => new Promise((resolve, reject) => {
    Lib = Peer;
    if(!keep) set("connecting");
    /* The host claims the table's id; the guest takes whatever id the
       rendezvous hands out and dials the host's. */
    if(!keep && Lib && (host || !P2)) peer = host ? new Peer(pid, peerOpts) : new Peer(undefined, o.peerOpts || undefined);

    const handle = {
      code,
      /* Point the channel at a message handler. Anything that arrived
         before now is flushed in order, so the handshake cannot be lost
         in the gap between the channel opening and the session existing. */
      listen(fn){
        sink = fn || null;
        if(sink && backlog.length){ const q = backlog; backlog = []; q.forEach(m => sink(m)); }
      },
      send: m => { if(conn && conn.open) conn.send(m); },
      /* THE FIRST FRAME, WITHOUT CONSUMING IT (HIDDEN HANDS H3). A phone that
         sits down cannot tell an H2 host from a judge until the other end
         speaks: a judge's first frame is its seat offer. Resolves with that
         frame (or null after `ms`), and leaves it at the front of the backlog
         for whoever `listen`s next. */
      first(ms){
        return new Promise(res => {
          if(backlog.length) return res(backlog[0]);
          const prev = sink; let done = false;
          sink = m => { backlog.push(m); if(!done){ done = true; sink = prev; res(m); } };
          setTimeout(() => { if(!done){ done = true; sink = prev; res(null); } }, ms || 2500);
        });
      },
      close(){
        if(keep && !closed) goodbye();
        closed = true; clearInterval(stillT); shutDoors(); left(); clearTimeout(again); clearTimeout(dialT); clearTimeout(helloT); clearInterval(beatT);
        try { if(conn) conn.close(); } catch(_){}
        try { if(peer) peer.destroy(); } catch(_){}
        set("closed", "you left the table");
      },
      hold, wake, bye: () => { if(keep || !host) goodbye(); },
      via: () => conn && conn.open ? (conn.pipe ? "pipe" : "direct") : null,
      status: () => status,
      peer: () => peer
    };
    /* `o.onHandle(handle)`: the handle BEFORE the channel opens (a host waits for its foe here). A caller that is torn down while it waits
       closes it, which takes the claimed id back off the rendezvous; the promise alone hands it over only once a foe arrives. */
    if(o.onHandle){ try { o.onHandle(handle); } catch(_){} }

    /* A SAVED GAME (`o.keep` from the start): the line is this handle's to find, and nobody waits for it here */
    if(keep){ set("reconnecting"); hold(keep); if(host) hostUp(); else redial(0); return resolve(handle); }

    const refuse = e => {
      const t = (e && e.type) || "";
      /* Translate the rendezvous's vocabulary into the table's. These
         two are not errors in any real sense — they are the answers to
         "is this table free?" and "is anyone sitting here?" — and a
         player should see them as such. */
      const msg =
        t === "unavailable-id" ? "That table is already taken — try another code."
      : t === "peer-unavailable" ? "Nobody is sitting at table " + code + " yet."
      : t === "browser-incompatible" ? "This browser cannot open a table (no WebRTC)."
      : t === "network" || t === "server-error" ? "Cannot reach the matchmaking relay — check the connection."
      : String((e && e.message) || e || "Could not reach the other phone.");
      set("error", msg);
      reject(Object.assign(new Error(msg), {type: t, handle}));
    };
    const seated = c => { attach(c); set("connected"); resolve(handle); };
    /* THE HOST'S DOOR BEFORE A GAME: whoever speaks first is the friend. A second caller is turned away, but where the table waits (`o.waits`) the friend
       at it is asked first: a phone that loaded its page again is that second caller, and the line it left behind still looks open */
    const greeter = c => { const said = []; let mine = false;
      const sit = () => { mine = true; const was = conn; if(was){ conn = null; drop(was); set("waiting", code); } seated(c); said.splice(0).forEach(d => hear(c, d)); };
      c.on("data", d => { if(mine) return; said.push(d); if(said.length > 1) return; if(closed || keep) return drop(c);
        if(!(conn && conn.open)) return sit(); if(!o.waits) return drop(c);
        const at = Date.now(), of = conn; word("?"); setTimeout(() => { if(closed || keep || (conn === of && conn.open && heard >= at) || (conn && conn !== of && conn.open)) return closed ? drop(c) : full(c); sit(); }, T.wake); }); };

    if(P2 && !host){
      /* THE FRIEND'S FIRST CALL: direct, the pipe, direct once more (the pipe may be what is blocked). Two plain "nobody there" are an answer. */
      const said = [], turns = [Lib && [Lib, T.first], [P2, T.pipe], Lib && [Lib, T.pipe]].filter(Boolean);
      const next = e => {
        if(e) said.push(e); if(closed) return;
        const nobody = said.filter(x => x.type === "peer-unavailable");
        if(!turns.length || nobody.length > 1) return refuse(nobody[0] || said[0]);
        const [L, ms] = turns.shift(), p = peer = L === P2 ? new L() : new L(undefined, o.peerOpts || undefined);
        let done = false; const fail = x => { if(done) return; done = true; clearTimeout(t); try { p.destroy(); } catch(_){} next(x && x.type ? x : {type: "timeout", message: "Could not reach the other phone."}); };
        const t = setTimeout(fail, ms);
        p.on("error", fail);
        p.on("open", () => {
          if(done || closed) return;
          const c = p.connect(pid, {reliable: true, serialization: "json"}); if(!c) return fail();
          c.on("open", () => { if(done || closed) return drop(c); done = true; clearTimeout(t); seated(c); });
          c.on("error", fail); c.on("close", fail);
        });
      };
      set("dialling", code); return next();
    }
    if(P2){
      /* THE HOST'S TWO DOORS: whoever speaks first on either is the friend */
      greet = greeter;
      let bad = Lib ? null : {type: "network"}, shut = false; const both = () => { if(bad && shut && !conn && !closed) refuse(bad); };
      watch = d => { d.on("open", () => { shut = false; if(!closed && !conn && status !== "waiting") set("waiting", code); }); d.on("error", () => { shut = true; both(); }); };
      openDoor();
      if(!Lib) return;
      /* the rendezvous out of reach is no dead table while the pipe's door stands */
      const first = peer; peer.on("disconnected", () => { if(peer === first) reclaim(); });
      peer.on("error", e => { if(peer !== first || outlives((e && e.type) || "") || conn) return; if(e && e.type === "unavailable-id"){ shutDoors(); return refuse(e); } bad = e || {}; both(); });
      peer.on("open", () => { const back = claimed; claimed = true; wait = RECLAIM_MS; if(!conn && !(back && status === "waiting")) set("waiting", code); if(!back) peer.on("connection", c => keep ? caller(c) : greet(c)); });
      return;
    }

    const first = peer;
    peer.on("disconnected", () => { if(peer === first) reclaim(); });
    peer.on("error", e => { if(peer !== first || outlives((e && e.type) || "")) return; refuse(e); });

    peer.on("open", () => {
      const back = claimed; claimed = true; wait = RECLAIM_MS;
      if(back){ if(!(conn && conn.open)) set("waiting", code); return; }   /* the same table, claimed again: its door is already hung */
      if(host){
        set("waiting", code);
        peer.on("connection", c => {
          if(keep) return caller(c); if(o.waits) return greeter(c);
          /* One opponent per table. A third phone dialling in is turned
             away rather than silently becoming a second guest whose
             actions the sequencer would interleave into the match. */
          if(conn && conn.open){ try { c.close(); } catch(_){} return; }
          attach(c);
          c.on("open", () => { set("connected"); resolve(handle); });
        });
      } else {
        set("dialling", code);
        /* RELIABLE AND ORDERED. PeerJS defaults are not, and an unordered
           channel would hand net.js a sequence gap on every reorder — it
           would read as a dead channel and resync in a loop. */
        const c = peer.connect(pid, {reliable: true, serialization: "json"});
        if(!c){ const m = "Could not open a channel to table " + code + "."; set("error", m); return reject(new Error(m)); }
        attach(c);
        c.on("open", () => { set("connected"); resolve(handle); });
      }
    });
  }));
}

/* ---- the judge's table (HIDDEN HANDS H3) -----------------------------
   A THIRD DEVICE holds the deck, so it must take TWO channels, not one.
   It claims the table's id exactly as a host does (a player dials the same
   code either way) and, instead of resolving on the first connection,
   resolves once the id is claimed and hands every channel to
   `o.onConnection(chan)` as it opens. Who sits where is not decided here:
   hub.js binds channels to seats. Each `chan` has the host handle's shape —
   {send, listen, close, onClose} — and buffers until somebody listens. */
function openJudge(o){
  o = o || {};
  const code = normalize(o.code);
  const onStatus = o.onStatus || (() => {});
  const onConnection = o.onConnection || (() => {});
  if(!isValid(code)) return Promise.reject(new Error("ROOM-CODE: a table code is " + CODE_LEN + " characters"));
  let peer = null, status = "loading", closed = false;
  const chans = new Set();
  const set = (st, detail) => { status = st; onStatus(st, detail); };
  set("loading");
  return loadLib(o).then(Peer => new Promise((resolve, reject) => {
    set("connecting");
    peer = new Peer(peerIdFor(code), o.peerOpts || undefined);
    const handle = {
      code,
      close(){
        closed = true;
        for(const c of chans) try { c.close(); } catch(_){}
        try { if(peer) peer.destroy(); } catch(_){}
        set("closed", "you closed the table");
      },
      status: () => status,
      channels: () => chans.size,
      peer: () => peer
    };
    peer.on("error", e => {
      const t = (e && e.type) || "";
      const msg = t === "unavailable-id" ? "That table is already taken — try another code."
        : t === "browser-incompatible" ? "This browser cannot open a table (no WebRTC)."
        : t === "network" || t === "server-error" ? "Cannot reach the matchmaking relay — check the connection."
        : String((e && e.message) || e);
      set("error", msg);
      reject(Object.assign(new Error(msg), {type: t, handle}));
    });
    peer.on("open", () => {
      set("waiting", code);
      peer.on("connection", c => {
        let sink = null, backlog = [], onClose = null, gone = false;
        const chan = {
          send: m => { if(c.open) c.send(m); },
          listen(fn){ sink = fn || null; if(sink && backlog.length){ const q = backlog; backlog = []; q.forEach(m => sink(m)); } },
          onClose(fn){ onClose = fn; if(gone && fn) fn(); },
          close(){ try { c.close(); } catch(_){} }
        };
        const bye = () => { if(gone) return; gone = true; chans.delete(chan); if(onClose) onClose(); };
        c.on("data", d => { try { const m = typeof d === "string" ? JSON.parse(d) : d; if(sink) sink(m); else backlog.push(m); } catch(_){} });
        c.on("close", bye);
        c.on("error", bye);
        c.on("open", () => { if(closed) return; chans.add(chan); set("connected", chans.size); onConnection(chan); });
      });
      resolve(handle);
    });
  }));
}

/* Test seam: the drills inject a fake Peer, so the memoized real library
   must be forgettable between them. */
function _resetLib(){ libPromise = null; }

return {ROOM_V, NS, LIB_URL, ALPHABET, CODE_LEN,
        makeCode, normalize, isValid, peerIdFor, leanIdFor, loadLib, open, openJudge, _resetLib};
});
