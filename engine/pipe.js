/* ============================================================
   Dawnblade engine — pipe.js (B2b, v9.26): THE SECOND PIPE

   Two phones on networks that cannot reach each other (a phone company's, an office's) never get a direct line, whatever PeerJS does.
   The same frames then cross the server's broadcast channel: phone to phone through the service, with no function call and no row stored.

   IT IS SHAPED LIKE PEERJS, on purpose. `lib({secret, channel})` answers a constructor engine/room.js uses exactly as it uses the
   library's Peer: a host makes one with an id and hears "connection"; a guest makes one without and calls `connect`. So who may come
   back, the redial and the heartbeat's meaning have ONE copy (room.js), whichever pipe carries them.

   ---- WHO CAN LISTEN --------------------------------------------------
   The channel is public: whoever knows its name can listen and speak there. So the name and the key are both made from a SECRET only the
   two phones hold: first the random key in the friend's link (after the #, which no server is ever sent), and once a game is dealt the
   lobby's own secrets (room.js `hold`). Four letters are never a secret: a link without its key has the direct line only.
     - every frame is sealed (AES-GCM, WebCrypto); what fails to open is dropped, with no answer
     - a frame says which phone spoke and on which line, inside the seal's own check: a line has one random half from EACH phone, so a
       recorded conversation played back opens nothing
     - the service itself sees sizes and times, never a word

   ---- NOTHING IS LOST, NOTHING COMES TWICE ----------------------------
   net.js reads a gap as a dead line, and a broadcast promises nothing. Each frame is numbered; the other side says how far it has come,
   riding on its own frames when it can; what is not answered goes again. Frames said in one breath travel as one message: the free plan
   counts messages (each one twice: sent, and received).

   ---- WHAT IT CARRIES IN THE CLEAR ------------------------------------
     {v, f: "g"|"h" who speaks, k: "hi"|"yo"|"up"|"d", g: the guest's half of the line's name, i: iv, x: the sealed text}
     hi  a guest calls                      sealed: {}
     yo  the host answers                   sealed: {h: its half}
     up  a host has come to its door        sealed: {}   a guest whose line still looks open asks at once whether it is; silence ends it
     d   everything after                   sealed: {a: how far I have heard, b: [[n, frame]...], p: 1 = please answer, z: 1 = I am leaving}
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory(require("./sha256.js"));
  else root.DawnPipe = factory(root.DawnSHA);
})(typeof self!=="undefined" ? self : this, function(SHA){

const PIPE_V = 1;
/* batch: frames said together go together · ack: how long an answer may wait for a frame to ride on · again: unanswered, so sent again, slower
   each time up to `slow` · hi: the call repeats · nobody: joined and still no answer · join: the channel itself never opened · tick: silence is
   counted in these; after one the other side is asked, after `miss` of them the line is dead · doubt: how long that answer may take once the host said `up` */
const TUNE = {batch: 15, ack: 300, again: 1500, slow: 6000, hi: 1500, nobody: 5000, join: 12000, tick: 6000, miss: 3, doubt: 2500, pend: 15000};
const BIG = 48000, MAX_PEND = 6;   /* characters in one message (the service takes 256 KB); calls that may stand half-open at a host's door */

const web = () => typeof crypto !== "undefined" && crypto && crypto.subtle && crypto.getRandomValues ? crypto : null;
/* a page without WebCrypto (plain http on a home network) has the direct line only */
const canSeal = () => !!web() && typeof btoa === "function" && typeof TextEncoder === "function";
const newKey = () => SHA.nonce();
const topicOf = secret => "friend:" + SHA.sha256("dawnblade-pipe-topic|" + secret);
const b64 = u => { let s = ""; for(let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
const unb64 = s => { const t = atob(s), u = new Uint8Array(t.length); for(let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };

/* the seal: one key per secret; `about` (who, what, which line) is checked with it and never sent as such */
function sealer(secret){
  const C = web(), enc = new TextEncoder(), dec = new TextDecoder(), hex = SHA.sha256("dawnblade-pipe-key|" + secret), raw = new Uint8Array(32);
  for(let i = 0; i < 32; i++) raw[i] = parseInt(hex.substr(i * 2, 2), 16);
  const key = C.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
  return {
    seal: async (about, o) => { const iv = C.getRandomValues(new Uint8Array(12)), ct = await C.subtle.encrypt({name: "AES-GCM", iv, additionalData: enc.encode(about)}, await key, enc.encode(JSON.stringify(o)));
      return {i: b64(iv), x: b64(new Uint8Array(ct))}; },
    open: async (about, m) => { try { return JSON.parse(dec.decode(await C.subtle.decrypt({name: "AES-GCM", iv: unb64(m.i), additionalData: enc.encode(about)}, await key, unb64(m.x)))); } catch(_){ return null; } }
  };
}

/* o: {secret, channel(topic, onFrame, onState) -> {send(payload), close()}, tune} -> a Peer constructor, or null where a pipe cannot be.
   `channel` is the transport's (engine/servertable.js `supabaseTransport`); onState says "joined" | "lost" */
function lib(o){
  if(!o || !o.secret || !o.channel || !canSeal()) return null;
  const T = {...TUNE, ...(o.tune || {})}, topic = topicOf(o.secret), S = sealer(o.secret);

  function emitter(){ const h = {}; return {on(ev, fn){ (h[ev] = h[ev] || []).push(fn); }, fire(ev, d){ (h[ev] || []).slice().forEach(fn => fn(d)); }}; }

  return function PipePeer(id){
    const me = this, E = emitter(), host = id != null, who = host ? "h" : "g", other = host ? "g" : "h";
    const lines = new Map();   /* the guest's half -> the line */
    let ch = null, joined = false, everJoined = false, outQ = Promise.resolve(), inQ = Promise.resolve(), joinT = null;
    me.id = id || "pipe"; me.pipe = true; me.destroyed = false; me.disconnected = false; me.sent = 0; me.heard = 0;
    me.busy = () => lines.size > 0;
    me.on = (ev, fn) => { E.on(ev, fn); return me; };

    const about = (f, k, g, h) => [PIPE_V, topic, f, k, g, h || ""].join("|");
    const put = m => { if(ch && joined){ me.sent++; ch.send(m); return true; } return false; };
    /* sealing takes a moment each time, so frames wait their turn: they leave in the order they were said */
    const post = (k, g, h, body) => { outQ = outQ.then(() => S.seal(about(who, k, g, h), typeof body === "function" ? body() : body)).then(s => { put({v: PIPE_V, f: who, k, g, i: s.i, x: s.x}); }).catch(() => {}); return outQ; };

    function line(g, h){
      const L = emitter(), c = {pipe: true, peer: me, open: false, closed: false, on(ev, fn){ L.on(ev, fn); return c; }};
      let n = 0, heardTo = 0, out = [], flushT = null, ackT = null, againT = null, wait = T.again, tickT = null, silent = 0, fresh = false, bye = null, words = 0;
      c.h = h;
      const frame = extra => ({a: heardTo, ...(extra || {})});
      /* what has not been sent yet, or (all) everything not answered */
      const flush = all => {
        clearTimeout(flushT); flushT = null; if(c.closed) return;
        const go = []; let size = 0;
        for(const q of out){ if(q.sent && !all) continue; if(go.length && size + q.s.length > BIG) break; size += q.s.length; q.sent = true; go.push(q); }
        if(!go.length) return;
        clearTimeout(ackT); ackT = null;
        post("d", g, c.h, () => frame({b: go.map(q => [q.n, q.m])}));
        if(out.some(q => !q.sent)) flushT = setTimeout(flush, T.batch);
        if(!againT) again();
      };
      const again = () => { againT = setTimeout(() => { againT = null; if(c.closed || !out.length) return; wait = Math.min(wait * 2, T.slow); flush(true); }, wait); };
      const say = extra => { clearTimeout(ackT); ackT = null; post("d", g, c.h, () => frame(extra)); };
      const end = told => {
        if(c.closed) return; if(!told) flush(); c.closed = true; c.open = false; [flushT, ackT, againT].forEach(clearTimeout); clearInterval(tickT); lines.delete(g);
        if(!told && c.h) outQ = outQ.then(leave);   /* the last words first, then the goodbye: on a busy phone it overtook "I have left the table", and the friend read "away" (v9.90) */
        L.fire("close");
      };
      /* the word goodbye is sealed beforehand: a page on its way out has no time to seal one */
      const leave = () => { if(bye) put(bye); else if(c.h) post("d", g, c.h, {a: 0, z: 1}); };
      c.leave = leave;
      c.send = m => { if(!c.open) return; const s = JSON.stringify(m); out.push({n: ++n, m: JSON.parse(s), s, sent: false}); if(!flushT) flushT = setTimeout(flush, T.batch); };
      c.close = () => end(false);
      c.up = () => {
        if(c.open || c.closed) return; c.open = true;
        S.seal(about(who, "d", g, c.h), {a: 0, z: 1}).then(s => { bye = {v: PIPE_V, f: who, k: "d", g, i: s.i, x: s.x}; }).catch(() => {});
        /* SILENCE IS COUNTED IN TICKS, not read off the clock: a page that slept wakes with one tick, not with an hour of silence. The guest
           asks first, the host only if that did not come: one question and one answer serve both */
        tickT = setInterval(() => { if(fresh){ fresh = false; silent = 0; return; } if(++silent >= T.miss) return end(false); if(silent > (host ? 1 : 0)) say({p: 1}); }, T.tick);
        if(tickT.unref) tickT.unref();
        L.fire("open");
      };
      c.hear = f => {
        fresh = true; silent = 0; words++;
        if(f.z) return end(true);
        if(f.a > 0){ const was = out.length; out = out.filter(q => q.n > f.a); if(out.length !== was){ wait = T.again; clearTimeout(againT); againT = null; if(out.some(q => q.sent)) again(); } }
        let news = false, old = false;
        for(const e of Array.isArray(f.b) ? f.b : []){ if(c.closed) return; if(!Array.isArray(e)) continue; if(e[0] <= heardTo) old = true; else if(e[0] === heardTo + 1){ heardTo++; news = true; L.fire("data", e[1]); } else old = true; }
        if(c.closed) return;
        /* heard before, or one missing: the other side does not know how far we are, so it is told at once */
        if(old || f.p) say(); else if(news && !ackT) ackT = setTimeout(say, T.ack);
      };
      c.doubt = () => { if(!c.open) return; const w = words; say({p: 1}); setTimeout(() => { if(words === w) end(true); }, T.doubt); };
      c.flushNow = () => { if(out.length) flush(true); };
      lines.set(g, c); return c;
    }

    async function read(m){
      if(me.destroyed || !m || m.v !== PIPE_V || m.f !== other || typeof m.g !== "string" || typeof m.x !== "string" || typeof m.i !== "string") return;
      const c = lines.get(m.g);
      if(m.k === "hi"){
        if(!host || !(await S.open(about("g", "hi", m.g), m)) || me.destroyed) return;
        let L = lines.get(m.g);
        if(!L){ if([...lines.values()].filter(x => !x.open).length >= MAX_PEND) return; L = line(m.g, SHA.nonce()); const t = setTimeout(() => { if(!L.open) L.close(); }, T.pend); if(t.unref) t.unref(); }
        post("yo", m.g, "", {h: L.h});
      } else if(m.k === "up"){
        if(!host && await S.open(about("h", "up", ""), m)) lines.forEach(L => L.doubt());
      } else if(m.k === "yo"){
        if(host || !c || c.h) return;
        const f = await S.open(about("h", "yo", m.g), m); if(!f || typeof f.h !== "string" || c.h || c.closed) return;
        c.h = f.h; c.up(); post("d", m.g, c.h, {a: 0});   /* the host opens its end when it hears its own half said back */
      } else if(m.k === "d" && c && c.h){
        const f = await S.open(about(other, "d", m.g, c.h), m); if(!f || c.closed) return;
        me.heard++;
        if(host && !c.open){ if(f.z) return c.close(); E.fire("connection", c); c.up(); }
        c.hear(f);
      }
    }

    /* a guest's call; the target is whoever else holds the secret */
    me.connect = () => {
      const g = SHA.nonce(), c = line(g, null); let left = Math.max(1, Math.ceil(T.nobody / T.hi));
      const call = () => { if(c.closed || c.h || me.destroyed) return;
        if(left-- <= 0){ c.close(); return E.fire("error", {type: "peer-unavailable", message: "nobody answered"}); }
        post("hi", g, "", {}); setTimeout(call, T.hi); };
      call(); return c;
    };
    me.destroy = () => {
      if(me.destroyed) return; [...lines.values()].forEach(c => c.close()); me.destroyed = true; clearTimeout(joinT);
      const x = ch; outQ.then(() => setTimeout(() => { ch = null; joined = false; try { if(x) x.close(); } catch(_){} }, 60));   /* the goodbyes leave first */
    };

    joinT = setTimeout(() => { if(!everJoined && !me.destroyed) E.fire("error", {type: "network", message: "the channel did not open"}); }, T.join);
    /* after this constructor has returned: its caller has not hung a listener yet */
    setTimeout(() => {
      if(me.destroyed) return;
      ch = o.channel(topic, m => { inQ = inQ.then(() => read(m)).catch(() => {}); }, st => {
        if(me.destroyed) return;
        joined = st === "joined"; if(!joined) return; if(host) post("up", "", "", {});
        if(!everJoined){ everJoined = true; clearTimeout(joinT); E.fire("open", me.id); } else lines.forEach(c => c.flushNow());
      });
    }, 0);
  };
}

return {PIPE_V, TUNE, canSeal, newKey, topicOf, sealer, lib};
});
