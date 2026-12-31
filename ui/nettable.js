/* ============================================================
   ui/nettable.js — DawnUINetTable: A TABLE WITH A PERSON BEHIND THE SESSION'S SURFACE (out of ui/session.js at v9.48). On demand, with the two-phone modules
   (ui/lazy.js, group "net"); callers open one through DawnUISession.openNetworked, which hands `make` what a local game and this one share.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory();
  else root.DawnUINetTable = factory();
})(typeof self !== "undefined" ? self : this, function(){

function tableOf(shared){
const {root, openDb, heroCardOf, preloadArt, savedBoard, watched} = shared;

/* ============================================================
   NETWORKED TABLES — a server table (engine/servertable.js) and two phones (engine/room.js) behind the SAME surface.
   Both hand back a CHANNEL ({send, listen, first, close, status, code}), so ONE adapter drives either: it runs the lobby the
   way every table does (hello, hero, a SEALED throw, the seating, a sideboard, the answers to the seed commitment),
   deals the page's own way (buildMatch), and seats net.js's referee session. NO NEW RULES: every step is the engine's.
   The person's choices are made FOR them until the lobby screens exist: their hero (?hero=), a random throw, "first" if they
   win it, the self-play default loadout (the same stand-in openLocal wears).

   Before the game the surface answers state() === null; phase() says where it is:
     connecting | lobby | playing | ended | closed | fault        onPhase(fn) -> unsubscribe
   (lobby() is the lobby's state, for a screen that wants to say who it waits on.)
   A TABLE THAT DRAFTS ITS HEROES (B7b, engine/draft.js): from the flip on `draft()` is its state, `awaiting()` is "draft" while the word is this phone's, `draftSay(x, auto)` says it.
   The line is kept from there, and so is the draft on this phone (ui/line.js): a phone call or a page loaded again costs nobody the draft.
   ============================================================ */
const FRAME = {JUDGE: "judge", LOBBY: "lobby", NET: "net"};
const THROWS = ["rock", "paper", "scissors"];

/* o: {how: "server-create"|"server-join"|"server-reclaim"|"room-host"|"room-guest"|"lean-join", code, hero, transport?, keep?, Peer?, tune?, sleep?,
       rand?, now?, build?, throwPick?(round) -> "rock"|"paper"|"scissors", chooser?: "first"|"second", onStatus?} */
function openNetworked(o0, env){
  env = env || root;
  const o = {...o0};   /* its hero may still be chosen (`sitDown`) */
  let L = env.DawnLobby, N = env.DawnNet;
  const server = /^server/.test(o.how);
  /* M13 S5c, A LEAN RANKED TABLE ("lean-join", app.js's ranked finder): the seat is held at the SERVER (engine/servertable.js `open({lean})`), the game
     is a lean ROOM between the two phones (PeerJS at the table's own id, `DawnRoom.leanIdFor`; seat 0 hosts). The server keeps what a room cannot:
     each seat's lobby commitments, posted BEFORE the foe sees them (`srv.commit`), checked against the foe's before the deal; and each seat's record
     (`srv.submit`) once both decks are open. Its numbers reach the end screen through `channel().rank()`, as a refereed ranked table's do. */
  const leanRk = o.how === "lean-join";
  let host = o.how === "room-host", srv = null, settle = null;   /* what this seat tells the server: ui/settle.js */
  let ruled = null, parted = false, line = null, told = !o.resume;   /* B4b, a ranked game: the server's own ending of a game still open here; the judge is replaying it. line: ui/line.js. told: a screen is listening to a game picked up again */
  let build = o.build || (L ? L.buildId(env.APP_VER, env.DATA_VER) : null);
  /* S3: on play.html the lobby, the net and the room load when a networked table opens (ui/lazy.js), so `start` waits for them first */
  async function ready(){
    if(!L || !N || !env.DawnRoom){
      if(!env.DawnUILazy) throw Object.assign(new Error("this page cannot open a networked table"), {why: "unavailable"});
      await env.DawnUILazy.load("net", env);
      L = env.DawnLobby; N = env.DawnNet;
    }
    if(build == null) build = L.buildId(env.APP_VER, env.DATA_VER);
  }
  const heroes = Object.fromEntries(env.HEROES.map(h => [h.k, h]));
  const decks = Object.fromEntries(env.HEROES.filter(h => env.DECKS[h.k]).map(h => [h.k, env.DawnGame.parseDeck(env.DECKS[h.k])]));
  const subs = new Set(), steps = new Set(), phs = new Set(), evs = new Set(), events = [];
  let ch = null, seat = host ? 0 : o.how === "room-guest" ? 1 : null, lob = null, spec = null, sess = null, db = null;
  const heroMemo = {};
  /* A ROOM PLAYS THE LEAN PROTOCOL (M13 S3c): each phone steps only its own copy (net.js `createLeanSession`); `deckSeed`
     is this seat's private shuffle, committed in the lobby (`deckc`) and kept on this phone until the game's end (S4).
     A server table and a judged room still play the referee (until S4). */
  const lean = !server;
  /* A FRIENDS' TABLE HAS RULES (B6a, engine/house.js): the host's are `o.rules`; `lob.rules` is what both read once the hello is in */
  const friends = lean && !leanRk, ruleOf = k => lob && lob.rules ? lob.rules[k] : null;
  /* ANOTHER ROUND (B6c, ui/round.js): `pair` outlives this surface; `tag` is the round's name, on every frame of it (none in a pair's first game); `ownWords` this
     phone's own words in its lobby, told again on a new line; `handed`: the next surface has the line */
  let pair = o.pair || null, tag = null, ownWords = [], handed = false;
  /* both hands lie open (the sheet's `open`, ui/openhand.js) */
  let hands = null, early = null;
  /* the hero draft: sat: the guest has read the rules and sat down (nobody names a hero) · held: the line is kept already · dk: this phone's sealed choice, until it may be shown */
  let sat = false, held = false, dk = null;
  /* A RANKED TABLE BEFORE ITS DEAL (B7c, ui/parley.js): its words are signed, the game counts from the moment both have sat, and the judge times a word that does not come */
  let pl = null, pinK = null, front = !(o.manual && o.manual.show);
  const DR = () => env.DawnDraft, drafts = () => lean && ruleOf("heroes") === "draft";
  /* a move may be asked back (the sheet's `back`, engine/back.js, ui/takeback.js) */
  let tb = null;
  const BK = () => ruleOf("back") && env.DawnBack || null;
  const post = (chn, m) => { if(ch) ch.send({ch: chn, m, ...(tag ? {a: tag} : {})}); };
  let deckSeed = null, revealed = false, key = null;   /* key: this phone's own for this game, to sign its heads with (engine/heads.js) */
  /* S4, THE REVEAL AND THE AUDIT: at the game's end this seat opens its deck seed (lobby `deckr`); once both are open, this
     phone rebuilds the WHOLE game and replays the log (net.js `auditLean`). `audit` is null until it is decided:
     {ok, steps} | {ok: false, at, seat, why} | {ok: false, forfeit: seat, why} (the foe never opened its deck in REVEAL_MS).
     A failed audit is DISPUTED: S5 sends it to the server referee; nothing here overturns the result on the board. */
  let audit = null, auditT = null, deckShown = false, unpackFn = null, dealt0 = null;
  const REVEAL_MS = o.revealMs || 90000;
  let phase = "connecting", seedH = null, openK = null, boardK = null, sentSeed = false, reclaimed = o.how === "server-reclaim", lastState = null, dead = false;
  const rand = o.rand;
  const queue = [];   /* net frames that beat the session */
  /* THE LINK, HONESTLY (SCREENS-REJOIN.md): the channel's own status, as the channel last said it. A server table's `status()` is live
     (connecting | waiting | seated | reconnecting | unavailable | closed); a room's is its last onStatus word (connected | closed | error). */
  let linkSt = null, empty = false, lastWord = 0; const lks = new Set();   /* empty: whoever sat here before the deal has left again; lastWord: when the lobby last moved */
  const onSt = x => { const had = linkSt; linkSt = x; if(x === "connected"){ empty = false; lastWord = Date.now(); } if(line) line.status(x);
    /* BEFORE THE DEAL (LB, v9.50): somebody sits at this table already; and at a ranked one the other player is gone, for nobody calls again before a game is there to keep */
    if(x === "full" && !sess && !dead) return fault("that table is taken");
    if(leanRk && lob && !sess && !dead && phase !== "fault" && (x === "closed" || x === "error") && !(pl && pl.seated())) return fault("the other player left before the deal");
    /* a kept line said "connected" again although it was: it moved to a pipe of its own, and a word may have gone down with the old one (B7c) */
    /* a friend left before the deal: the table stands empty again, and the next one to sit down gets a lobby of their own */
    if(tag || held){ if(x === "connected" && !dead && !(sess && sess.log().length)){ mine(); try { post(FRAME.LOBBY, {t: "more"}); } catch(e){} } }
    else if(friends && host && ch && !sess && !dead && !o.between){ if(x === "waiting" && lob){ empty = lob.builds[1] != null; lob = null; done(); setPhase("connecting"); } else if(x === "connected" && had !== "connected") lobby(); } if(hands && x === "connected" && had !== "connected") hands.tell(true); if(tb && x === "connected" && had !== "connected") tb.tell(); lks.forEach(fn => { try { fn(x); } catch(e){} }); if(o.onStatus) o.onStatus(x); };
  /* THE COIN'S SEAM (header): `manual` pauses the lobby at the person's own throw / seating call */
  const manual = {...(o.manual || {})}, awaits = new Set(), rmFns = []; let side = false;
  let waiting = null;
  const holdFor = x => { if(waiting === x) return; waiting = x; awaits.forEach(fn => fn(x)); };
  const done = () => { if(waiting != null){ waiting = null; awaits.forEach(fn => fn(null)); } };
  const setPhase = p => { if(phase === p) return; phase = p; phs.forEach(fn => fn(p)); };
  const emit = e => { if(line) line.heard(e);
    if(e.t === "judge-parted") parted = true; else if(e.t === "record" && e.claim) Promise.resolve().then(rule);
    events.push(e); evs.forEach(fn => fn(e)); };
  let faultWhy = null;
  const fault = why => { if(/^(won|lost) before/.test(faultWhy || "")) return; faultWhy = why; emit({t: "fault", reason: why}); setPhase("fault"); };

  /* THIS PHONE'S OWN WORDS, SAID AGAIN on a new line, and whenever the other phone asks: the one that came back may be the only one of the two that knows it was away, and then
     nobody else would say what was lost on the way (B7b; seen on the second pipe, ui/round.js's lobby had it too) */
  const mine = () => pl ? pl.again() : ownWords.forEach(m => { try { post(FRAME.LOBBY, m); } catch(e){} });
  const say = m => {
    const r = L.reduce(lob, m);
    if(r.error && !r.error.dup) return emit({t: "refused", reason: r.error.why});   /* nor sent, nor tried again at once */
    if(!r.error) lob = r.state; lastWord = Date.now();
    if(pl){ pl.say(m); return step(); }
    if(friends) ownWords.push(m);
    keepDraft();   /* on this phone before the other one hears it: a page that dies in between has still said it */
    try { post(FRAME.LOBBY, m); } catch(e){ emit({t: "refused", reason: String(e && e.message || e)}); }
    step();
  };
  const keepDraft = () => { if(held && (lob.draft || pl) && !sess && phase !== "fault") line.draft({lob, said: ownWords, ...(pl ? {words: pl.saved(), pinK} : {}), seedH, openK, boardK, deckSeed, sentSeed, revealed, dk}); };
  /* a ranked phone's word, signed and in its place: is it one the lobby takes? */
  const signed = m => { const r = L.reduce(lob, m); if(r.error){ emit({t: "refused", reason: r.error.why}); return false; } lob = r.state; lastWord = Date.now(); keepDraft(); step(); return true; };
  /* the other ranked phone's first word, before anybody sits down: is there a game these two could play? */
  const met = m => { if(m.t !== "hello" || m.v !== L.LOBBY_V) return "the two phones run different builds. Reload the page on both."; const s = L.reduce(lob, m).state;
    return s.fault || (!host && !L.ranksTo(s.rules) ? "The other phone wants to play this ranked game without the clock. Leave and look for another." : null); };
  const parley = saved => env.DawnUIParley.table({env, srv, seat, key, L, P: env.DawnParley, HD: env.DawnHeads, lob: () => lob, up: line.up, waiting: () => waiting, dealing: () => !!sess, wait: !front, saved, tune: o.parley,
    post: f => { if(ch) ch.send({ch: FRAME.LOBBY, ...f}); }, met, hear: signed, keep: () => keepDraft(), emit, fault: why => fault(why),
    seated(){ if(!held && !sess){ held = true; if(!saved) line.early(); keepDraft(); } step(); },
    auto(){ if(waiting === "throw") surface.throwNow(THROWS[Math.floor((rand ? rand() : Math.random()) * 3) % 3]); else if(waiting === "seat") surface.callSeating("first"); else if(waiting === "board") surface.siding(false); else if(waiting === "draft") surface.draftSay(DR().defaultFor(lob.draft, seat, [o0.hero]), true); },
    /* the judge has ended it before a card was dealt */
    over(r){ if(settle) settle.stop(); line.drop(); done(); fault((r.result && r.result.winner === seat ? "won" : "lost") + " before the deal"); }});
  const hear = m => {
    if(m && m.t === "more"){ if(tag || held) mine(); return; }
    if(m && m.t === "hello" && m.v !== L.LOBBY_V) return fault("the two phones run different builds. Reload the page on both.");   /* a version apart, neither can read the other: said, not waited out (B6a) */
    const r = L.reduce(lob, m);
    if(r.error && !r.error.dup) emit({t: "refused", reason: r.error.why});
    if(!r.error) lob = r.state; lastWord = Date.now();
    if(!r.error) keepDraft();
    step();
  };

  function step(){
    if(dead || !lob || seat == null) return;
    const st = L.stepOf(lob), me = seat;
    if(st === "fault"){ fault(lob.fault); return; }
    if(sess){ endgame(); return; }
    if(phase === "connecting") setPhase("lobby");
    if(pl && !pl.seated()) return;      /* nobody shows a hero before both have sat down */
    if(lob.draft && lob.heroes[me] != null) o.hero = lob.heroes[me];
    if(st === "throw" && friends && drafts() && !host && manual.sit && !tag && !sat && lob.seals[me] == null){ holdFor("sit"); return; }
    if(st === "draft"){
      const d = lob.draft; if(!held){ held = true; line.early(); keepDraft(); }
      if(dk && DR().canOpen(d, me)){ const k = dk; dk = null; return say(k); }
      if(DR().stepOf(d).k === "open" || DR().waitingOn(d).indexOf(me) < 0) return done();
      if(manual.draft){ holdFor("draft"); return; }
      surface.draftSay(DR().defaultFor(d, me, [o0.hero]), true); return;
    }
    if(reclaimed && st !== "ready") return;   /* a reloaded seat already answered every step; the table replays them */
    if(st === "hero" && lob.heroes[me] == null){
      if(lean && !lob.rules) return;                        /* the friend waits for the table's rules, then for its own word on them */
      if(friends && !open().length) return fault("This table's rules allow no hero at all.");
      if(friends && !host && manual.sit && !tag){ holdFor("sit"); return; }
      if(friends && !host && ruleOf("heroes") === "same"){ if(lob.heroes[0] == null) return; o.hero = lob.heroes[0]; }
      return say(L.hero(me, wearing(o.hero)));
    }
    if(st === "throw"){
      if(lob.seals[me] == null){
        if(manual.throw && ruleOf("first") !== "random" && !drafts()){ holdFor("throw"); return; }   /* a table that draws who starts asks nobody */
        const pick = o.throwPick ? o.throwPick(lob.round) : THROWS[Math.floor((rand ? rand() : Math.random()) * 3) % 3];
        const k = L.throwSeal(me, lob.round, pick, rand); openK = k.open; return say(k.seal);
      }
      if(openK && openK.round === lob.round && L.canOpen(lob, me)){ const k = openK; openK = null; return say(k); }
    }
    if(st === "seat" && lob.winner === me && lob.first == null){
      if(manual.seat){ holdFor("seat"); return; }
      return say(L.seating(me, o.chooser || "first"));
    }
    if(st === "board" && lob.boards[me] == null){
      /* the player's saved sideboard (J7), made legal for this deck; the default when none is kept. SEALED first, opened
         once both are sealed (RULING, user, 2026-12-10: no seat sees the foe's board before it has locked its own). A Sideboard that stands
         open is not saved yet: the seal waits for it (J530) */
      if(lob.boardCs[me] == null){
        if(side && ruleOf("boards") !== false){ holdFor("board"); return; }
        const b = ruleOf("boards") === false ? env.DawnBuild.defaultBoard(heroes[o.hero], decks[o.hero], db) : env.DawnBuild.boardFor(heroes[o.hero], decks[o.hero], db, savedBoard(env, o.hero));
        const k = L.sideboard(me, b.gearIdx, b.cuts || {}, rand, b.start); boardK = k.open; return say(k.seal);
      }
      if(boardK && L.canOpenBoard(lob, me)){ const k = boardK; boardK = null; return say(k); }
    }
    /* LEAN: once its board is open, a seat commits to its own deck (the board rides inside the hash). At a lean RANKED table the server
       takes the commitment first (seat 0's seed commitment with it), and only then does the foe see it */
    if(lob.lean && lob.boards[me] != null && lob.deckCs[me] == null && deckSeed == null){
      const k = pinK || L.deckCommitMsg(rand, me, lob.boards[me], key && key.pk);
      if(srv && !pinK){ pinK = k; keepDraft(); }      /* written down before the server has it: a page that comes back can still open it */
      if(srv) return settle.pin(k, () => { deckSeed = k.deckSeed; say(k.msg); });
      deckSeed = k.deckSeed; return say(k.msg);
    }
    /* LEAN RANKED: both decks are committed — nothing is dealt until the server holds the SAME commitments this lobby was shown */
    if(srv && lob.lean && lob.deckCs[0] != null && lob.deckCs[1] != null && !settle.verified()) return settle.verify(step);
    /* the guest (a room's) answers the host's commitment; at a server table each player answers the referee's */
    if(lob.seedC && !sentSeed && (server ? lob.seedGs && lob.seedGs[me] == null : !host && lob.seedG == null)
      && !(lob.lean && (lob.deckCs[0] == null || lob.deckCs[1] == null))){ sentSeed = true; return say(L.seedAnswer(rand, me)); }
    /* LEAN: the host opens its half once the guest has answered (both decks were committed before the answer) */
    if(lob.lean && host && lob.seedG != null && lob.seedH == null && !revealed){ revealed = true; return say(L.seedReveal(seedH, me)); }
    if(st === "ready") begin();
  }

  /* A FRIENDS' LOBBY, from its first word. The host's begins again for every friend who sits down before a game is dealt (engine/room.js `waits`) */
  function lobby(){
    seedH = openK = boardK = deckSeed = dk = null; sentSeed = revealed = sat = held = false; ownWords = []; done();
    lob = L.newLobby({code: ch.code, judge: false, lean, pool: Object.keys(decks), ...(tag ? pair.terms() : {})});
    if(host){ say(L.hello(0, build, lean, o.rules)); const sc = L.seedCommitMsg(rand); seedH = sc.seedH; say(sc.msg); }
    else say(L.hello(1, build, lean));
  }
  /* the hero this phone names: its own, or at a table of drawn heroes one drawn here, once */
  const open = () => Object.keys(decks).filter(h => ruleOf("ban").indexOf(h) < 0);
  let drawn = false;
  function wearing(k){
    if(lob.held && lob.held[seat] != null) return o.hero = lob.held[seat];   /* a further round: this hero stays (ui/round.js `terms`) */
    if(drawn || !friends || ruleOf("heroes") !== "random") return k;
    const all = open(); drawn = true;
    return o.hero = all[Math.floor((rand ? rand() : Math.random()) * all.length) % all.length];
  }

  /* the line to the other phone, a table kept on this one and the way back to it: ui/line.js (B2, B4c) */
  async function meetLean(){
    const c = await line.first();
    if(!c) return;
    if(dead){ try { c.close(); } catch(_){} return; }
    ch = c;
    if(!key) return fault("This browser cannot sign a ranked game. Open Dawnblade in Safari or Chrome and look for another game.");
    lob = L.newLobby({code: srv.code, judge: false, lean: true, pool: Object.keys(decks)}); pl = parley();
    /* A RANKED GAME IS PLAYED TO THE CLOCK (B4b): the host says so, a guest plays nothing else (`step`), and the server rates nothing else */
    if(host){ say(L.hello(0, build, true, o.rules || L.RANKED_RULES)); const sc = L.seedCommitMsg(rand); seedH = sc.seedH; say(sc.msg); }
    else say(L.hello(1, build, true));
    ch.listen(onFrame);
  }
  /* the server ended the game while the board was still open here (a silence, a replay): the table shows that ending like any other */
  function rule(){
    const st = sess && sess.state(); if(ruled || !st || st.over || !srv) return;
    const k = srv.rank(), r = k.result; if(!r && !k.disputed) return;
    ruled = r ? {winner: r.winner, how: r.how} : {winner: null, how: "disputed"};
    if(surface.timer) surface.timer.end();
    tell();
  }
  /* a game that was over before its page came back is told to the table, once the table is there to hear it */
  function tell(){ const g = surface.state(); if(!told || !g || !g.over) return; finished(g.over); setPhase("ended"); subs.forEach(fn => fn(g)); }

  /* ---- the pair's side of it (B6c, ui/round.js) ---- */
  function finished(over){ if(!pair || pair.open() || !over || !lob || handed) return; pair.finish({winner: over.winner, how: over.how, heroes: lob.heroes, chooser: lob.winner}); line.between(); }
  const face = {frame: f => onFrame(f), status: x => onSt(x), old: () => tag, lobby: () => (!!tag || held) && !sess,
    /* this round is no round any more: the other phone does not have it */
    undone(){ if(dead || handed) return; done(); if(surface.timer) surface.timer.stop(); line.between(); setPhase("between"); },
    /* the other phone saw this game end, and its last move never came (the log is asked for first) */
    left(){ line.drop(); },
    behind(e){ if(ruled || !sess) return; setTimeout(() => { const st = sess.state(); if(dead || handed || ruled || !st || st.over) return; ruled = e; if(surface.timer) surface.timer.end(); told = true; tell(); }, o.soon || env.DawnUIRound.SOON); }};
  const newPair = saved => { const p = env.DawnUIRound ? env.DawnUIRound.make({seat, code: o.code, rules: o.rules || (o.resume && (o.resume.rules || (o.resume.lob && o.resume.lob.rules))) || null, saved}) : null; if(p && o.resume) p.token = o.resume.token; return p; };
  /* the line and the pair go to the next surface; this one stays on the screen until it is replaced */
  function hand(more){
    handed = true; pair.drop(face); line.release(); line.close(); if(auditT){ clearTimeout(auditT); auditT = null; } if(surface.timer) surface.timer.stop();
    return openNetworked({...o, resume: null, onStatus: null, hero: o.hero, rules: lob ? lob.rules : o.rules, ...more, pair}, env);
  }

  function begin(){
    if(lob.lean) return beginLean();
    const spec0 = host ? L.matchSpec(lob, seedH) : L.matchSpec(lob);
    if(!spec0) return fault("The seed did not open its commitment — leave and open a new table.");
    spec = spec0;
    let m, g = null;
    try {
      /* ONLY A ROOM'S HOST DEALS; everybody else builds a BLIND match from the spec (the cards, never the game) for the catalog */
      m = env.DawnBuild.buildMatch(host ? spec0 : {...spec0, seed: "blind|" + spec0.seedC}, {db, heroes, decks});
      /* both seats are people: each is asked its pitch order at the end phase's (c) (CR 4.4.3c) */
      if(host) g = env.DawnJudge.newMatch({builds: m.builds, names: m.names, heroKeys: m.heroKeys, first: m.first, seed: m.seed, askPitch: [true, true]});
    } catch(e){ return fault("Could not deal the match: " + (e.message || e)); }
    preloadArt(env, db, m.builds, m.heroKeys);
    const catalog = env.DawnWire.makeCatalog(m.builds.flatMap(b => [...(b.deck || []), ...(b.gear || []), ...(b.startItem ? [b.startItem.card] : [])]));
    const names = m.names, heroKeys = m.heroKeys;
    sess = N.createSession({
      seat, host, referee: true, check: env.DawnInvariants.errors, reduce: env.DawnJudge.reduce, legal: env.DawnJudge.legal, seal: env.DawnJudge.seal,
      catalog, build, state: host ? g : null,
      send: f => ch && ch.send({ch: FRAME.NET, m: f}),
      onState: (st, info) => {
        if(info && info.action && lastState) steps.forEach(fn => fn({seat: info.seat, action: info.action, prev: lastState, next: st}));
        lastState = st;
        if(st && st.over) setPhase("ended"); else if(phase === "lobby") setPhase("playing");
        subs.forEach(fn => fn(st));
      },
      onEvent: e => emit(e)
    });
    surface.names = names; surface.heroKeys = heroKeys;
    if(ch.setHave) ch.setHave(() => sess.seq());
    queue.splice(0).forEach(f => sess.receive(f));
    if(!host) sess.join();
    lastState = sess.state();
    setPhase("playing");
    subs.forEach(fn => fn(sess.state()));
  }

  /* THE LEAN TABLE: this phone deals ITS OWN copy (its deck in its own shuffle, the foe's in a stranger's order the view
     masks) and steps it; the host only sequences. No phone ever holds the other's hidden cards. */
  function endgame(){
    if(dead || !lob || !lob.lean || !sess || audit) return;
    const st = sess.state();
    if(!st || !st.over) return;
    finished(st.over);
    if(!deckShown && deckSeed != null){ deckShown = true; return say(L.deckReveal(seat, deckSeed)); }
    if(lob.deckRs && lob.deckRs[0] != null && lob.deckRs[1] != null){ if(auditT){ clearTimeout(auditT); auditT = null; } return decide(runAudit()); }
    if(!auditT) auditT = setTimeout(() => { auditT = null;
      if(!audit && !dead){ decide({ok: false, forfeit: 1 - seat, why: "the other phone never opened its deck"}); if(settle) settle.claim(); } }, REVEAL_MS);
  }
  /* S5: once both decks are open the RECORD (lobby.js `leanRecord`) rides on the audit — what the phone submits to the server (S5b) */
  function decide(r){
    let record = null;
    try { const st = sess.state(); record = r.forfeit == null ? L.leanRecord(lob, sess.log(), {match: srv ? srv.code : (ch && ch.code) || null, over: st && st.over, turns: st && st.turn}) : null; } catch(e){ record = null; }
    audit = record ? {...r, record} : r; emit({t: "audit", ...audit});
    if(settle && record) settle.record(record, 0, !r.ok);
  }
  function runAudit(){
    try {
      const sp = L.matchSpec(lob, {deckSeeds: lob.deckRs});
      if(!sp) return {ok: false, at: 0, seat: null, why: "the opened decks do not rebuild this match"};
      const m = env.DawnBuild.buildMatch(sp, {db, heroes, decks});
      const g = env.DawnJudge.newMatch({builds: m.builds, names: m.names, heroKeys: m.heroKeys, first: m.first, seed: m.seed, askPitch: [true, true]});
      const V = env.DawnView;
      const r = N.auditLean({back: BK(), truth: {...g, lean: true}, log: sess.log(), reduce: env.DawnJudge.reduce, common: V.common, leanCopy: V.leanCopy,
        hash: env.DawnWire.hash, clock: L.clockOf(lob.rules), level: V.level, unpack: unpackFn, mine: {seat, state: sess.state()}});
      if(r.ok) return {ok: true, steps: r.steps};
      return {ok: false, at: r.at, seat: r.seat, why: r.why};
    } catch(e){ return {ok: false, at: 0, seat: null, why: "the audit could not run: " + (e.message || e)}; }
  }

  function beginLean(back){
    const spec0 = L.matchSpec(lob, {seat, deckSeed});
    if(!spec0) return fault("This phone's deck did not open its own commitment — leave and open a new table.");
    spec = spec0;
    let m, g;
    try {
      m = env.DawnBuild.buildMatch(spec0, {db, heroes, decks});
      g = env.DawnJudge.newMatch({builds: m.builds, names: m.names, heroKeys: m.heroKeys, first: m.first, seed: m.seed, askPitch: [true, true]});
    } catch(e){ return fault("Could not deal the match: " + (e.message || e)); }
    if(pair && !o.rules) pair.rules = lob.rules;
    preloadArt(env, db, m.builds, m.heroKeys);
    const C = env.DawnCards, V = env.DawnView;
    const catalog = env.DawnWire.makeCatalog(m.builds.flatMap(b => [...(b.deck || []), ...(b.gear || []), ...(b.startItem ? [b.startItem.card] : [])]));
    /* revealed cards cross slim (a name and its instance fields) and are filled from this phone's card data */
    const pack = a => a && a.rv ? {...a, rv: a.rv.map(r => ({...r, card: C.slimCard(r.card, db)}))} : a;
    const unpack = a => a && a.rv ? {...a, rv: a.rv.map(r => ({...r, card: C.fatCard(r.card, db)}))} : a;
    unpackFn = unpack; dealt0 = V.leanCopy(g, seat);
    try { sess = N.createSession({
      seat, host, lean: true, back: BK(), save: () => line.save(), restore: back || null, reduce: env.DawnJudge.reduce, legal: env.DawnJudge.legal, seal: env.DawnJudge.seal,
      wall: o.wall, rests: friends, stamp: env.DawnJudge.ownReveals, common: V.common, pack, unpack, catalog, build, state: dealt0, clock: L.clockOf(lob.rules), heads: env.DawnHeads ? env.DawnHeads.of(lob, seat, key, env) : null,
      send: f => post(FRAME.NET, f),
      onState: (st, info) => {
        parted = false;
        if(info && info.action && lastState) steps.forEach(fn => fn({seat: info.seat, action: info.action, prev: lastState, next: st}));
        lastState = st;
        if(st && st.over) setPhase("ended"); else if(phase === "lobby") setPhase("playing");
        if(hands) hands.tell();
        subs.forEach(fn => fn(st));
        if(tb && info && info.action) tb.moved(info.seat, info.action);
        /* the rope of the decision that has just opened, at once and not at the next beat */
        if(surface.timer) Promise.resolve().then(surface.timer.look);
        /* after the step returns: the session calls onState BEFORE it logs the commit, and the audit replays the log */
        if(st && st.over) Promise.resolve().then(endgame);
      },
      onEvent: e => emit(e)
    }); } catch(e){ if(back) throw Object.assign(new Error("the kept game no longer replays: " + (e.message || e)), {why: "old-save"}); throw e; }
    if(pl) pl.halt();
    surface.names = m.names; surface.heroKeys = m.heroKeys;
    if(ruleOf("open") && env.DawnUIOpenHand){ hands = env.DawnUIOpenHand.make({db, seat, state: () => surface.view(), up: () => linkSt === "connected", post: x => { try { post("open", x); } catch(e){} }}); if(early) hands.hear(early); }
    if(ch && ch.setHave) ch.setHave(() => sess.seq());
    if(BK() && env.DawnUITakeBack) tb = env.DawnUITakeBack.make({sess, seat, rest: line.rest, post: x => { try { post("back", x); } catch(e){} }});
    line.hold();
    if(settle) settle.watch();
    const ck = L.clockOf(lob.rules);
    if(env.DawnUIPair && (ck.rope || ck.match)) surface.timer = env.DawnUIPair.pair({env, sess, seat, resumed: !!back, every: o.every, judge: leanRk ? () => settle && settle.court() : null, parted: () => parted, away: line.away,
      foe: () => surface.foeName || m.names[1 - seat], fault: why => emit({t: "clock-fault", reason: why})});
    queue.splice(0).forEach(f => sess.receive(f));
    if(!host && !back) sess.join();
    lastState = sess.state();
    if(hands) hands.tell(true);
    setPhase("playing");
    subs.forEach(fn => fn(sess.state()));
  }

  function onFrame(f){
    if(!f || typeof f !== "object" || dead) return;
    if(f.ch === FRAME.JUDGE){
      if(f.seat != null && seat == null){ seat = f.seat; surface.seat = seat; lob = L.newLobby({code: f.code || (ch && ch.code), judge: true}); say(L.hello(seat, build)); }
      return;
    }
    if(f.ch === "open"){ if(hands) hands.hear(f.m); else early = f.m; return; }
    if(f.ch === "no"){ if(friends && !host && !sess && !tag) fault("your friend is not ready"); return; }   /* the host shut the table before both sat down (J334) */
    if(f.ch === "back"){ if(tb) tb.hear(f.m); return; }
    if(f.ch === FRAME.LOBBY){ if(pl) pl.take(f); else if(lob && !leanRk) hear(f.m); return; }
    if(f.ch === FRAME.NET){ if(sess) sess.receive(f.m); else queue.push(f.m); }
  }

  const surface = {
    seat: seat == null ? 0 : seat, pick: {get hero(){ return o.hero; }, how: o.how, mate: o.mate || null}, names: [null, null], heroKeys: [o.hero, null], networked: true, server,
    takeback: () => tb, pair: () => pair, tag: () => tag, open: () => hands ? hands.now() : null, onOpen: fn => hands ? hands.on(fn) : () => {},
    /* both want another round: the surface it is played on, started; or the page between two games. Either takes the line with it */
    next: hero => { if(!pair || handed || !pair.begin()) return null; const n = hand({between: false, ...(hero ? {hero} : {})}); n.up = n.start(); n.up.catch(() => {}); return n; },
    pause: () => { const n = hand({between: true}); n.up = n.start(); n.up.catch(() => {}); return n; },
    phase: () => phase, onPhase: fn => { phs.add(fn); return () => phs.delete(fn); },
    lobby: () => lob, code: () => srv ? srv.code : pair ? pair.code : ch && ch.code,
    /* S4: null until decided (a lean room only): {ok, steps} | {ok: false, at, seat, why} | {ok: false, forfeit, why} */
    audit: () => audit,
    /* a lean ranked table's channel is the room, with the server seat's account beside it (`rank()`: the end screen's numbers; `lean()`) */
    fault: () => faultWhy,
    channel: () => srv ? {...(ch || {}), code: srv.code, rank: srv.rank, lean: srv.lean} : ch,
    /* this phone's own link: null before there is a channel. A server table answers its live status; a room, the last word its channel said */
    link: () => { try { if(server && ch && ch.status) return ch.status(); } catch(e){} return linkSt; },
    linkWhy: () => { try { return ch && ch.closedWhy ? ch.closedWhy() : null; } catch(e){ return null; } },
    onLink: fn => { lks.add(fn); return () => lks.delete(fn); },
    /* a finished (or abandoned) game's seat must not be offered again: the key is deleted from this phone's store; a room has none to forget */
    forget: () => { try { if(line) line.forget(); if(ch && ch.forget) ch.forget(); } catch(e){} },
    /* a game between two phones is kept on this one and calls back by itself (B2; a ranked one since B4c). away(): the other phone has been gone a moment at a
       friend's table, or stuck() says why this window cannot go on; a ranked table plays on through the judge and is away only when another window has it */
    kept: () => lean && !!sess, stuck: () => line ? line.stuck() : null, away: () => !!line && line.gone(),
    past: () => sess && sess.past ? sess.past() : [], resumed: !!o.resume,
    /* a finished game between two phones, for Look back: this phone's own copy from the first deal (the other's hidden cards have no names in it) and the moves both agreed on.
       It is read here and nowhere kept, sent or logged */
    story: () => lean && sess && dealt0 && surface.state().over ? {seat, start: dealt0, over: surface.state().over, actions: (BK() ? BK().effective(sess.log()) : sess.log()).map(c => ({s: c.seat, a: unpackFn(c.action), ...(c.s ? {n: c.s} : {})}))} : null,
    state: () => { const st = sess ? sess.state() : null; return ruled && st && !st.over ? {...st, over: ruled} : st; },
    /* the referee session's state IS this seat's view; a lean copy is re-masked (its own side stays whole: its own screen) */
    view: () => sess && (lob && lob.lean && env.DawnView ? env.DawnView.reView(sess.state(), seat) : sess.state()),
    legal: a => sess ? env.DawnJudge.legal(sess.state(), a, seat) : "the game has not begun",
    holder: () => sess && !ruled ? env.DawnJudge.waitingOn(sess.state()) : null,
    submit: a => !sess ? "the game has not begun" : ruled ? "the game is over" : surface.timer ? surface.timer.submit(a) : sess.submit(a),
    timer: null,
    subscribe: fn => { subs.add(fn); if(sess && !told){ told = true; Promise.resolve().then(tell); } return () => subs.delete(fn); },
    onStep: fn => { steps.add(fn); return () => steps.delete(fn); },
    /* A FRIENDLY OR RANKED TABLE has no coach (SCREENS-FLOW F8): the AI never answers for a person's seat there */
    ranked: () => { try { const c = srv || ch; return !!(c && c.rank && c.rank().ranked); } catch(e){ return false; } },
    suggest: () => null,
    events: () => events.slice(), onEvent: fn => { evs.add(fn); return () => evs.delete(fn); },
    heroArt: i => null,
    /* a networked table knows each hero by the key its side carries (public: both sides' heroes are on the table) */
    heroCard: i => { const st = sess && sess.state(), k = st && st.sides && st.sides[i] ? st.sides[i].heroKey : null;
      if(!k) return null; if(!(k in heroMemo)) heroMemo[k] = heroCardOf(env, db, heroes, decks, k); return heroMemo[k]; },
    /* THE FRIEND'S WORD ON THE TABLE'S RULES (B6a, `manual.sit`): read them (`rules()`), then sit down, with a hero where the rules leave the choice */
    rules: () => lob ? lob.rules || null : host ? o.rules || null : null, here: () => !!(lob && lob.builds[1 - seat] != null),
    /* who sat here has left before the deal; how long the other player has owed this lobby a word (ms; 0 while the word is this phone's) */
    empty: () => empty, owed: () => lob && !sess && waiting == null && (lob.draft || (lob.heroes[0] != null && lob.heroes[1] != null)) && phase !== "fault" ? Date.now() - lastWord : 0,
    sitDown(k){
      if(waiting !== "sit") return "not waiting on you";
      const how = ruleOf("heroes");
      if(how === "draft"){ sat = true; done(); step(); return null; }
      if(how === "own" && !heroes[k]) return "no such hero";
      if(how === "own" && ruleOf("ban").indexOf(k) >= 0) return "that hero is not allowed at this table";
      if(how === "same" && lob.heroes[0] == null) return "your friend has not chosen yet";
      o.hero = how === "same" ? lob.heroes[0] : how === "random" ? wearing(k) : k;
      done(); say(L.hero(seat, o.hero)); return null;
    },
    /* the draft (B7b): null before the flip is won. A word is refused in words; the last one, the hero of the three, is sealed first and opens by itself */
    draft: () => lob && lob.draft || null,
    draftSay(x, auto){
      const d = lob && lob.draft; if(!d || sess || DR().waitingOn(d).indexOf(seat) < 0) return "not waiting on you";
      if(DR().stepOf(d).k === "open" || DR().legal(d, seat).indexOf(x) < 0) return "not now";
      done();
      if(DR().stepOf(d).k === "choice"){ const k = DR().chooseFor(seat, x, rand); dk = L.draftWord(k.open); say(L.draftWord(k.seal)); return null; }
      say(L.draftWord(DR().word(d, seat, x, auto))); return null;
    },
    /* a ranked table before its deal (ui/parley.js): the page is in front, so this phone may sit down · the one who judges it · what the other player is called */
    show: () => { front = true; if(pl) pl.show(); }, table: () => pl, counts: () => !!pl && pl.counts(), other: () => srv ? srv.names()[1 - seat] : null,
    awaiting: () => waiting, onAwait: fn => { awaits.add(fn); return () => awaits.delete(fn); },
    throwNow(pick){
      if(waiting !== "throw") return "not waiting on a throw";
      if(THROWS.indexOf(pick) < 0) return "a throw is rock, paper or scissors";
      done(); const k = L.throwSeal(seat, lob.round, pick, rand); openK = k.open; say(k.seal); return null;
    },
    /* the Sideboard is open in front of this player, or shut again */
    siding(on){ side = !!on; if(!side && waiting === "board"){ done(); step(); } },
    callSeating(choice){
      if(waiting !== "seat") return "not waiting on the seating call";
      if(choice !== "first" && choice !== "second") return "first or second";
      done(); say(L.seating(seat, choice)); return null;
    },
    coin: () => lob ? {winner: lob.winner == null ? null : lob.winner, first: lob.first == null ? null : lob.first, throws: lob.throws ? lob.throws.slice() : []} : null,
    /* REMATCH — a server table only (the referee opens a new table once both ask); a room has no protocol for it */
    rematch: () => ch && ch.rematch ? ch.rematch() : null,
    onRematch(fn){ if(ch && ch.onRematch) return ch.onRematch(fn); rmFns.push(fn); return () => { const i = rmFns.indexOf(fn); if(i >= 0) rmFns.splice(i, 1); }; },
    askRematch(cancel){ return ch && ch.askRematch ? ch.askRematch(cancel) : Promise.reject(Object.assign(new Error("no rematch here"), {why: "no-rematch"})); },
    async again(){
      const r = surface.rematch();
      if(!server || !r || !r.table) throw Object.assign(new Error("no rematch table"), {why: "no-rematch"});
      surface.dispose();
      return openNetworked({...o, how: "server-join", code: r.table}, env).start();
    },
    status: () => sess ? sess.status() : phase,
    session: () => sess,
    /* open the channel and begin; resolves with the surface (rejects with the channel's own error: .why) */
    async start(){
      await ready();
      env.DawnCards.setCDN(env.CDN);
      db = openDb(env);
      if(lean && !o.resume && env.DawnHeads) key = await env.DawnHeads.mint(env);
      const common = {onStatus: onSt, ...(o.transport ? {transport: o.transport} : {}), ...(o.keep ? {keep: o.keep} : {}), ...(o.tune ? {tune: o.tune} : {}),
        ...(o.sleep ? {sleep: o.sleep} : {}), ...(o.rand ? {rand: () => 0.5} : {}), ...(o.now ? {now: o.now} : {}), have: () => sess ? sess.seq() : undefined, code: o.code};
      const old = why => Object.assign(new Error(why), {why: "old-save"}), r = o.resume || null;
      if(friends){ host = pair || r ? (seat = pair ? pair.seat : r.seat) === 0 : host; if(seat == null) seat = host ? 0 : 1; surface.seat = seat; if(!pair && (pair = newPair(r && r.pair))) pair.set(face); }
      if(lean) line = env.DawnUILine.lineFor({env, o, L, ranked: leanRk, pair, post, said: () => tag || held ? ownWords : [], asking: () => !!tb && tb.open(), at: () => ({ch, lob, seat, host, sess, dead, deckSeed, key, srv, held, shown: deckShown}), again: leanRk ? () => pl && pl.again() : null, words: () => pl ? pl.saved() : undefined, onLink: pair ? pair.status : onSt, fault, hush: () => { if(settle) settle.stop(); if(surface.timer) surface.timer.stop(); }});
      if(r && (r.wire !== env.DawnWire.WIRE_V || (r.lob && r.lob.v !== L.LOBBY_V) || (r.pre && (r.pre.lob.v !== L.LOBBY_V || (r.pre.lob.builds[r.seat] || build) !== build)))) throw old("the kept game is another version's");
      let said = null;
      if(leanRk){
        /* the seat first (a ranked seat: the sign-in, or the kept game's own key), then the room in the background: seat 0 waits there for the foe, seat 1 dials it */
        if(r) ({srv, said} = await line.seat(common));
        else srv = await env.DawnServerTable.sitAt({...common, ...(o.identity ? {identity: o.identity} : {}), ...(o.role ? {role: o.role} : {}), keep: line.chairs, lean: true});
        if(dead) return surface;
        seat = srv.seat; surface.seat = seat; host = seat === 0;
        settle = env.DawnUISettle.line({srv, seat, L, K: env.DawnClock, lob: () => lob, sess: () => sess, up: line.up, back: !!r, match: () => srv.code,
          deckSeed: () => deckSeed, fault, emit, tune: o.judge, words: () => pl ? pl.words() : undefined, accuse: () => pl && pl.accuse(), dealt: () => pl ? pl.dealt() : {ok: true}, settled: x => pl.answer(x)});
      }
      if(r && r.pre && leanRk){
        /* BEFORE THE DEAL OF A RANKED GAME (B7c): the lobby and both lists as this phone left them; the judge's word first, for the game may be over */
        ({lob, seedH, openK, boardK, pinK, deckSeed, sentSeed, revealed, dk} = r.pre); key = r.key; held = true;
        pl = parley(r.pre.words); pl.show(); setPhase("lobby"); pl.answer(said); if(phase === "fault") return surface;
        pl.resume(); keepDraft();      /* written anew at once: another window that still has this table lets go of it */
        const c = await line.back(); if(dead){ try { c.close(); } catch(_){} return surface; }
        ch = c; linkSt = linkSt || "reconnecting"; ch.listen(onFrame); line.listen(); pl.again(); step();
      } else if(r && r.pre){
        /* IN THE MIDDLE OF A DRAFT (B7b): the lobby as this phone left it, its own words to say again, and the line, which finds the other phone when it can */
        ({lob, said: ownWords, seedH, openK, boardK, deckSeed, sentSeed, revealed, dk} = r.pre); key = r.key || null; tag = pair.tag(); held = true; o.rules = r.rules;
        keepDraft();      /* at once, as a ranked one: two windows of one phone spoke for the same chair until the next word (v9.59) */
        const c = await line.back(); if(dead){ try { c.close(); } catch(_){} return surface; }
        ch = pair.ch = c; linkSt = pair.link(); setPhase("lobby"); c.listen(pair.route); line.listen(); step();
      } else if(o.between || (r && !r.lob)){
        /* BETWEEN TWO GAMES: nothing is dealt; the line is here already, or it is called */
        setPhase("between"); if(r) o.rules = r.rules;
        if(!pair.ch){ const c = await line.back(); if(dead){ try { c.close(); } catch(_){} return surface; } pair.ch = c; }
        ch = pair.ch; linkSt = pair.link(); if(!r) pair.set(face); else ch.listen(pair.route); line.listen(); line.between();
      } else if(o.pair){
        ch = pair.ch; tag = pair.tag(); linkSt = pair.link(); lobby(); pair.set(face);
      } else if(r){
        /* the kept game first, from this phone alone; then the line, which finds the other phone when it can */
        seat = r.seat; surface.seat = seat; host = seat === 0; lob = r.lob; deckSeed = r.deckSeed; key = r.key || null; tag = pair ? pair.tag() : null; ownWords = r.said || []; held = !!lob.draft;
        if(leanRk && r.words) pl = parley(r.words);
        beginLean(r.net);
        if(phase === "fault") throw old(faultWhy);
        if(said && said.refused !== "not-dealt") settle.heard(said);      /* nobody has asked the judge for anything yet: the first ask brings it the words (ui/parley.js `dealt`) */
        const c = await line.back();
        if(dead){ try { c.close(); } catch(_){} return surface; }
        ch = c; if(pair){ pair.ch = c; c.listen(pair.route); } else ch.listen(onFrame); endgame();
      } else if(leanRk){ meetLean();
      } else if(server){
        const ST = env.DawnServerTable, f = o.how === "server-create" ? ST.startTable : o.how === "server-reclaim" ? ST.reclaim : ST.sitAt;
        /* the page hands its door in (app.js: the transport, the sign-in that binds this seat to a PLAYER, the page's store for the seat keys): a ranked table needs the
           sign-in to be sat at. Nothing here reaches for a default sign-in: a drill that passes none is casual and never asks an auth service. `role` "creator" = the seat a seek opened */
        ch = await f({...common, ...(o.identity ? {identity: o.identity} : {}), ...(o.role ? {role: o.role} : {})});
        rmFns.splice(0).forEach(fn => ch.onRematch && ch.onRematch(fn));
        ch.listen(onFrame);
      } else {
        ch = await line.room(host);
        if(dead){ try { ch.close(); } catch(_){} return surface; }
        if(pair) pair.ch = ch;
        lobby();
        ch.listen(pair ? pair.route : onFrame);   /* last: a host's line counts from the friend's first word (room.js), which is this lobby's to hear */
      }
      return surface;
    },
    dispose(){
      if(hands) hands.stop(); if(tb) tb.stop();
      if(handed || dead){ dead = true; return; }
      if(pl){ if(pl.counts() && !(line && line.stuck())){ pl.quit(); line.drop(); } pl.stop(); }
      dead = true;
      /* "Not now", or the wait given up, with a friend at the door: they are told, not left calling (J334) */
      if(friends && host && !sess && !tag && !held && ch && surface.here()){ const c = ch; try { c.send({ch: "no"}); } catch(e){} ch = null; if(line) line.release(); setTimeout(() => { try { c.close(); } catch(e){} }, 300); }
      /* getting up from a table where no game is on: the other player is told, and nothing of it is kept here */
      if(pair && (pair.open() || ((tag || held) && !sess))){ const c = pair.ch || ch; pair.leave(held); ch = null; if(line){ line.release(); line.drop(); } if(c) setTimeout(() => { try { c.close(); } catch(e){} }, 300); }
      if(line) line.close(); if(auditT){ clearTimeout(auditT); auditT = null; } if(settle) settle.stop(); if(surface.timer) surface.timer.stop(); try { ch && ch.close(); } catch(e){} setPhase("closed"); }
  };
  watched(surface, env);
  return surface;
}

return openNetworked;
}
return {make: tableOf};
});
