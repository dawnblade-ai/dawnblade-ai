/* ============================================================
   ui/line.js — DawnUILine: THE LINE BETWEEN TWO PHONES, AND THE WAY BACK TO A GAME (out of ui/session.js at B4c; docs/MULTIPLAYER.md "B4c as built").
   On demand, with the two-phone modules (ui/lazy.js, group "net"). A friends' table (B2) and a ranked one (B4c) are kept by the same few lines:

     lineFor({env, o, L, ranked, at(), onLink, fault(why), hush()}) ->      `at()`: {ch, lob, seat, host, sess, dead, deckSeed, key, srv, shown}
       first()          a RANKED pair's first contact: seat 0 opens the table's own rendezvous, seat 1 dials it, again and again until it is up
       room(extra)      a friends' first contact
       hold()           the game is dealt: it is written to this phone after every move, and the line is KEPT: whichever phone loses the other calls again
       back()           the kept game's line, dialled at once
       seat(common)     a ranked game's chair at the server, claimed back -> {srv, said}: `said` is the judge's word, and it may be that the game is over
       save()           the slot, now
       status(x)        the channel's own word · heard(e)  the session's events · up()  can the other phone hear this one?
       stuck() · away() · gone() · done() · forget() · close()
       early() · draft(o)  a table that drafts its heroes (B7b): the line is KEPT from the flip on, and the draft is written to this phone after every word. A ranked one
                        from the moment both have sat down (B7c, ui/parley.js)
       between() · drop()  the slot of a pair between two games (B6c, ui/round.js), written and thrown away · listen()  the page's comings and goings, before a game is
                        dealt too · release()  the line now belongs to the next surface

   WHAT A RANKED TABLE DOES DIFFERENTLY. Its game goes on without the line (the judge carries the moves, ui/settle.js), so nothing here ever covers the table; two
   different builds talk through the judge instead of stopping; and its slot stands until the SERVER has settled the game, so a page that died on the last
   move still opens its deck. The slot holds the seat's key at the server beside the deck's secret and the signing key: never a backup, a report or a log.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory();
  else root.DawnUILine = factory();
})(typeof self !== "undefined" ? self : this, function(){

const nap = ms => new Promise(r => setTimeout(r, ms));
function lineFor(x){
  const {env, o, L, ranked} = x, F = env.DawnUIFriend || null, own = Math.random().toString(36).slice(2);
  /* the second pipe: the finder hands a way to ask, for its table is opened before the two-phone files have loaded, engine/pipe.js among them */
  const second = typeof o.line === "function" ? o.line() : o.line || null;
  const STILL = o.stillMs || 30000;      /* before the deal: no word from the other phone for this long, and they are gone (engine/room.js) */
  const T = {tries: 12, dial: 2500, reach: 8, ...(o.dialTries ? {tries: o.dialTries} : {}), ...(o.dialMs ? {dial: o.dialMs} : {})};
  let token = o.resume ? o.resume.token : x.pair ? x.pair.token : null, link = null, since = o.resume ? Date.now() : 0, stuck = null, odd = 0, offs = [], keep = null, over = false, pend = null;
  let chair = o.resume ? o.resume.srv || null : null;      /* {seat, key}: this seat at the server, as engine/servertable.js hands it to a `keep` */
  const chairs = {get: () => chair, set: (k, v) => { chair = v; }};
  const pending = h => { pend = h; if(x.at().dead){ try { h.close(); } catch(_){} } };

  /* the room's channel. A ranked pair meets at the server table's own rendezvous; the key of its second pipe comes from the server, a friend's from the link */
  function opts(extra){
    const srv = x.at().srv, tune = ranked ? o.lineTune : o.tune, pipe = second && second.pipe ? second : null;
    return {...(srv ? {code: srv.code, id: env.DawnRoom.leanIdFor(srv.code)} : {code: o.code}), ...(o.Peer ? {Peer: o.Peer} : {}), ...(tune ? {tune} : {}),
      ...(pipe ? {pipe: pipe.pipe, key: srv ? srv.line() : pipe.key} : {}), still: STILL, ...extra, onHandle: pending};
  }
  const front = () => { if(pend && pend.wake && !x.at().ch) pend.wake(); };      /* back from Messages, or another app, while nobody has come */
  const mint = () => { token = L.newToken(); if(x.pair) x.pair.token = token; if(F && second) offs.push(F.onShow(env, front)); return {token}; };
  const room = host => { if(!host && env.addEventListener){ const hide = () => { if(pend && pend.bye && !x.at().sess) pend.bye(); }; env.addEventListener("pagehide", hide); offs.push(() => env.removeEventListener("pagehide", hide)); }
    return env.DawnRoom.open(opts({host, ...(host ? {...mint(), waits: true} : {}), onStatus: x.onLink})); };
  async function first(){
    const {host} = x.at(), extra = host ? mint() : {};
    for(let i = 0; ; i++){
      let up = false;
      try { return await env.DawnRoom.open(opts({host, ...extra, onStatus: s => { if(s === "connected") up = true; if(up || (s !== "closed" && s !== "error")) x.onLink(s); }})); }
      catch(e){
        try { if(e && e.handle) e.handle.close(); } catch(_){}
        if(x.at().dead) return null;
        if(!host && e && e.type === "peer-unavailable" && i + 1 < T.tries){ await nap(T.dial); if(x.at().dead) return null; continue; }
        x.fault((e && e.message) || "Could not reach the other phone."); return null;
      }
    }
  }
  /* a pair's secrets are its first game's for the whole evening (ui/round.js) */
  const secrets = () => { const {lob, seat, srv} = x.at(); if(srv && srv.line() && env.DawnParley) return env.DawnParley.lineKeys(srv.line(), seat);      /* a ranked pair's are the server's key's from the moment both sit (B7c) */
    return x.pair ? x.pair.keys() || x.pair.keys(L.lineKeys(lob, seat)) : L.lineKeys(lob, seat); };
  const back = () => env.DawnRoom.open(opts({host: x.at().host, token, keep: secrets(), onStatus: x.onLink}));
  /* the chair first: a game the judge ended while this page was gone is never dealt as if it went on. No answer is asked for again; a "no" is an answer */
  async function seat(common){
    for(let i = 0; ; i++){
      try { const srv = await env.DawnServerTable.reclaim({...common, keep: chairs, lean: true}); return {srv, said: await (o.resume.pre ? srv.say({have: [0, 1].map(i => o.resume.pre.words[i === o.resume.seat ? "own" : "his"].length)}) : srv.call({have: o.resume.net.log.length}))}; }
      catch(e){ if(x.at().dead || (e && e.why && e.why !== "unavailable") || i + 1 >= T.reach) throw e; await nap(T.dial); }
    }
  }

  /* ---- the kept game ---- */
  function save(){
    const {sess} = x.at(); if(!keep || !sess || stuck === "elsewhere") return;
    const g = sess.state(); if(x.pair && ((g && g.over) || x.pair.open())) return;   /* `between` writes what is kept from here on */
    if(over || (!ranked && g && g.over)) F.clear(env, ranked); else keep(sess.kept());
  }
  function done(){ if(!ranked || over) return; over = true; if(keep && stuck !== "elsewhere") F.clear(env, true); }
  const head = () => ({code: ranked ? x.at().srv.code : o.code, seat: x.at().seat, hero: o.hero, mate: o.mate || null, wire: env.DawnWire.WIRE_V, token, own});
  function between(){ const {lob} = x.at(); if(F && x.pair && stuck !== "elsewhere") F.between(env, {...head(), rules: lob ? lob.rules : o.rules, pair: x.pair.state()}); }
  function early(){ const {ch, lob, seat} = x.at(); if(ranked){ if(ch && ch.hold) ch.hold(secrets()); return listen(); } if(!x.pair.keys()) x.pair.keys(L.draftKeys(lob, seat)); else if(x.pair.tag()) return listen(); if(ch && ch.hold) ch.hold(x.pair.keys()); listen(); }
  const draft = pre => { const {lob, key} = x.at(); if(F && stuck !== "elsewhere") F.early(env, {...head(), rules: lob.rules, key, ...(ranked ? {srv: chair} : {pair: x.pair.state()}), pre}); };
  const drop = () => { if(F && stuck !== "elsewhere") F.clear(env, ranked); };
  let heldOn = false;
  function hold(){
    const {ch, lob, seat, deckSeed, key} = x.at(), had = x.pair ? x.pair.keys() : x.at().held, k = secrets();
    if(F) keep = F.keeper(env, {...head(), deckSeed, key, lob: {...lob, deckRs: lob.deckRs ? [null, null] : lob.deckRs}, ...(ranked ? {srv: chair, words: x.words()} : {}), ...(x.pair ? {pair: x.pair.state(), said: x.said()} : {})});
    save();
    if(ch && ch.hold && !had) ch.hold(k);
    listen();
  }
  function listen(){
    if(heldOn) return; heldOn = true;
    if(!ranked && env.document && env.document.addEventListener){ env.document.addEventListener("visibilitychange", rest); offs.push(() => env.document.removeEventListener("visibilitychange", rest)); }
    rest();
    if(!env.addEventListener) return;
    const on = (t, k, fn) => { t.addEventListener(k, fn); offs.push(() => t.removeEventListener(k, fn)); }, now = () => x.at().ch, wake = () => { const c = now(); if(c && c.wake) c.wake(); };
    on(env, "pagehide", () => { const c = now(); if(c && c.bye) c.bye(); }); on(env, "pageshow", wake); on(env, "online", wake);
    if(!F) return;
    offs.push(F.onShow(env, wake));
    /* one game, one page: a second window that takes it up makes this one let go, of the server too */
    on(env, "storage", e => { if(e.key !== F.keyOf(ranked) || !e.newValue || x.at().dead) return; const s = F.kept(env, ranked); if(s && s.code === (ranked ? x.at().srv.code : o.code) && s.own !== own){ stuck = "elsewhere"; if(x.hush) x.hush(); try { now().close(); } catch(_){} } });
  }

  /* A FRIENDS' CLOCK STANDS STILL while the other phone is gone or this page is out of sight (B6a): a phone call costs nobody the game. A ranked one
     runs on, by the judge's word (ui/settle.js) */
  const rest = () => { const {sess} = x.at(); if(!ranked && sess && sess.rest) sess.rest(link !== "connected" || !!(x.asking && x.asking()) || !!(env.document && env.document.hidden)); };

  /* ---- what the line says ---- */
  function status(s){
    link = s; since = s === "connected" ? 0 : since || Date.now(); rest();
    const {ch, sess, dead, host, seat, deckSeed, shown} = x.at();
    if(!sess || dead || s !== "connected") return;
    odd = 0;
    /* it is back: the guest says how far it is, and a finished game's deck is opened again in case the other phone missed it */
    if(!host) sess.join();
    if(shown) try { if(x.again) x.again(); else x.post("lobby", L.deckReveal(seat, deckSeed)); } catch(e){}
  }
  function heard(e){
    if(e.t === "refused-by-host" || e.t === "refused-peer"){ if(ranked) odd = odd || Date.now(); else stuck = "old"; }
    else if(e.t === "joined" || e.t === "peer-joined"){ odd = 0; if(stuck === "old") stuck = null; }
    else if(!ranked && (e.t === "diverged" || e.t === "start-mismatch")) stuck = "parted";
    else if(e.t === "record" && (e.state === "settled" || e.state === "disputed" || (e.state === "refused" && !e.claim))) done();
  }
  /* since when the other phone cannot be heard; 0 while it can */
  const away = () => odd || since;
  return {first, room, back, seat, chairs, hold, save, done, status, heard, away, up: () => link === "connected" && !odd, stuck: () => stuck,
    /* a friend's table says after a moment that the other phone is gone; a ranked one goes on, and only another window stops it */
    gone: () => !!(x.at().sess && (stuck || (!ranked && since && Date.now() - since > 1500))),
    rest, early, draft, between, drop, listen, release: () => { pend = null; },
    forget: () => { if(F && keep && !x.pair && stuck !== "elsewhere" && (!ranked || over)) F.clear(env, ranked); },
    close: () => { offs.splice(0).forEach(f => f()); if(pend && pend !== x.at().ch) try { pend.close(); } catch(e){} }};
}
return {lineFor};
});
