/* ============================================================
   ui/settle.js — DawnUISettle: WHAT A LEAN RANKED SEAT TELLS THE SERVER (M13 S5c, A(3); out of ui/session.js at B3).
   The game is played phone to phone; the server (server/referee.js "THE LEAN RANKED TABLE") hears five things from each seat, all sent here
   over `srv`, the seat it holds (engine/servertable.js `open({lean})`):

     line({srv, seat, L, K, lob(), sess(), up(), back, match(), deckSeed(), fault(why), emit(e), tune?}) ->
       pin(k, then)    this seat's deck commitment and its public key, BEFORE the foe is shown them (`then`)
       verify(then)    the foe's commitments and key as this lobby holds them must be the ones the SERVER holds
       verified()
       record(rec, 0, check)  the record, once both decks are open; asked again until the server has settled the game. `check`: this phone's own replay failed, so the server plays it too
       watch()         THE JUDGE'S CLOCK (B4, engine/court.js), from the first move on: see below
       heard(r)        the judge's answer that a page coming back was given before it had a game to put it to
     claim()         the other phone never opened its deck: this seat's HALF record; the server forfeits a seat that stays silent
       stop()

   WHAT `watch` DOES, and nobody taps anything:
     the game waits on the OTHER phone, and its rope, its candles and ten seconds are gone      -> call the judge
     this phone's own move has gone unanswered for fifteen                                      -> show the server the move; the other phone owes the answer
     the server says the clock runs on THIS phone                                               -> its move at once if it has one, else how much of its time is left
     the server passes on what the other phone has shown                                        -> play it (net.js `hear`), so a cut line stops nobody
     the two games cannot both be right                                                         -> this seat's half record: the server replays both
     this page came back to its game, or the line will not let it move (B4c, `lone`)            -> its word to the judge, and once the other phone has had its time to say
                                                                                                   more, it plays on through the judge
     the line is down (or another build answers it) and this phone has a step out               -> shown after three seconds, not fifteen; the other's clock starts at fifteen
   A dropped line is no reason to call: the rope goes on burning meanwhile. An honest game makes no call at all (drilled). The server says "look" on this
   seat's channel; a phone that may have missed it (its channel is down, or one decision has run long) asks by itself, and so does a page that slept.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory();
  else root.DawnUISettle = factory();
})(typeof self !== "undefined" ? self : this, function(){

function line(x){
  const {srv, seat, L, fault, emit} = x, foe = 1 - seat;
  const J = {every: 1000, slack: 10, step: 15000, belt: 90000, blind: 45000, slept: 15000, limit: null, soon: 3000, back: 25000, lag: 10000, tell: 5000, ...(x.tune || {})};
  let pinning = false, verifying = false, verified = false, dead = false, recT = null, clmT = null;
  const seedC = () => seat === 0 ? x.lob().seedC : undefined;

  /* the server takes this seat's commitment, then the foe is shown it (a refusal or no answer: the table cannot be played) */
  function pin(k, then){
    if(pinning || dead) return;
    pinning = true;
    Promise.resolve(x.words ? x.words() : undefined).then(ws => srv.commit(k.msg.c, seedC(), k.msg.pk, x.lob().heroes, ws)).then(r => {
      if(dead) return;
      if(r.result) return x.settled(r);
      if(!r.ok) return fault(k.msg.pk ? "The server would not take this seat's deck commitment (" + r.refused + ") — leave and look for another game."
        : "This browser cannot sign a ranked game. Open Dawnblade in Safari or Chrome and look for another game.");
      then();
    }, e => { if(dead) return; pinning = false; setTimeout(() => pin(k, then), 2000); });      /* the game counts already (B7c): asked until the server answers, or the judge has ended it */
  }
  /* the foe's commitments as this lobby holds them must be the ones the SERVER holds (the foe posted its own before it sent them here) */
  function verify(then){
    if(verifying || verified || dead) return;
    const lob = x.lob();
    const same = c => !!c && c.seedC === lob.seedC && [0, 1].every(i => c.deckCs[i] === lob.deckCs[i] && !!c.pks && c.pks[i] === lob.pks[i] && !!c.heroes && c.heroes[i] === lob.heroes[i]);
    /* the seat that committed second already holds both in its own commit's answer: no second ask */
    if(same(srv.lean().commits)){ verified = true; return then(); }
    verifying = true;
    srv.commit(lob.deckCs[seat], seedC(), lob.pks[seat], lob.heroes).then(r => {
      verifying = false;
      if(dead) return;
      if(r.ok && same(srv.lean().commits)){ verified = true; return then(); }
      /* both are signed, so the server can see it: the phone that showed two decks loses (B7c) */
      verifying = true;
      Promise.resolve(x.accuse && x.accuse()).then(() => { if(!dead && !done) fault("The other phone showed this table a deck the server never saw — this ranked game cannot be played. Leave and look for another."); });
    }, e => { verifying = false; if(!dead) setTimeout(() => verify(then), 2000); });
  }
  /* the record goes to the server once; a seat that records first asks again (the same bytes) until the server has settled the game or the
     lone-record wait is over — each answer is the server's whole account, so the end screen hears the result either way */
  function record(rec, tries, check){
    if(dead) return;
    tries = tries || 0;
    srv.submit(rec, check).then(r => {
      if(dead) return;
      if(r.ok && r.waiting){
        const left = Number.isFinite(r.wait) ? Math.max(0, r.wait) : 120000, soon = [2000, 4000, 8000][tries];
        recT = setTimeout(() => { recT = null; record(rec, tries + 1, check); }, soon != null && soon < left ? soon : left + 500);
        return emit({t: "record", state: "waiting"});
      }
      emit(r.ok ? {t: "record", state: r.disputed ? "disputed" : "settled"} : {t: "record", state: "refused", why: r.refused});
    }, e => { if(!dead) emit({t: "record", state: "failed", why: (e && e.why) || "unavailable"}); });
  }
  /* this seat's HALF record (its own deck seed; the foe's as the lobby holds it), asked again until the server settles. `now`: the judge wants it in the middle of
     a game; without it a line that is back stops the asking. It carries what only this phone holds: the other's newest signed head (net.js `proof`) */
  /* the server hears the game's clock only once it holds the words that dealt it (B7c): said once, before the first call or claim. true: go on */
  let told = false;
  async function first(){
    if(told || !x.dealt) return true;
    const r = await x.dealt();
    if(dead || done) return false;
    if(r.result || r.disputed){ finish(r); return false; }
    if(!r.ok) throw new Error(r.refused || "not dealt");
    return told = true;
  }
  let claiming = false, claimed = -1;
  function claim(now){
    if(!told && x.dealt){ first().then(ok => { if(ok) claim(now); }, () => { claiming = false; rest(5000); if(!dead && !done) setTimeout(() => claim(now), 5000); }); return; }
    const sess = x.sess();
    if(dead || done || !srv.claim || !sess) return;
    const g = sess.state();
    if(!now && x.up() && !(g && g.over)) return;
    let half = null;
    try { half = L.leanRecord(x.lob(), sess.log(), {half: seat, deckSeed: x.deckSeed(), match: x.match(), over: g && g.over, turns: g && g.turn, proof: sess.proof()}); } catch(e){ half = null; }
    if(!half) return;
    claiming = true; claimed = sess.seq();
    srv.claim(half, g && Number.isInteger(g.turn) ? g.turn : 0).then(r => {
      if(dead || done) return;
      if(r.ok && r.waiting){
        if(clmT) clearTimeout(clmT);
        clmT = setTimeout(() => { clmT = null; claim(now); }, Math.max(0, Number.isFinite(r.wait) ? r.wait : 120000) + 500);
        return emit({t: "record", state: "waiting", claim: true, wait: r.wait});
      }
      if(r.ok && !r.result && !r.disputed){ claiming = false; saidLeft = null; court = null; return void ask(); }       /* the judge says where the game stands: play on */
      if(r.ok) return finish(r);
      claiming = false; rest(60000);
      emit({t: "record", state: "refused", why: r.refused, claim: true});
    }, e => { claiming = false; rest(5000); if(!dead) emit({t: "record", state: "failed", why: (e && e.why) || "unavailable", claim: true}); });
  }

  /* ---- the judge's clock ---- */
  let done = false, court = null, asking = false, again = false, notBefore = 0, beat = null, offPoke = null, lastBeat = 0, askedAt = 0, stepAt = null, saidLeft = null;
  let back = !!x.back, idleAt = null, idleUp = false, idles = {n: -1, k: 0}, retold = 0, short = false, shownAt = -1, eager = -1;
  const rest = ms => { notBefore = Math.max(notBefore, Date.now() + ms); };
  function finish(r){ if(done) return; done = true; halt(); emit({t: "record", state: r.disputed ? "disputed" : "settled", claim: true}); }
  function halt(){ if(beat){ clearInterval(beat); beat = null; } if(offPoke){ offPoke(); offPoke = null; } if(clmT){ clearTimeout(clmT); clmT = null; } }
  /* the seconds the open decision may last at most: what is left of the rope, the candles still there, the free two */
  const allowed = c => J.limit != null ? J.limit : x.K.most(c);
  /* what this phone still has of its own time */
  const mineLeft = (c, secs) => !c || !c.now || c.now.seat !== seat ? 0 : Math.max(0, Math.ceil(allowed(c) - secs));
  async function ask(word){
    if(dead || done || !srv.call) return;
    if(asking){ again = true; return; }
    asking = true;
    try {
      if(!await first()) return;
      const sess = x.sess(), st = word ? await sess.stand() : null;
      if(dead || done) return;
      if(st) shownAt = st.at.n;
      const g = sess.state(), r = await srv.call({...(st || {}), ...(st ? word : {}), have: sess.seq(), turn: g && Number.isInteger(g.turn) ? g.turn : 0});
      askedAt = Date.now();
      if(!dead && !done) heard(sess, r);
    } catch(e){ rest(5000); } finally { asking = false; }
    if(again){ again = false; ask(); }
  }
  function heard(sess, r){
    if(r.result || r.disputed) return finish(r);
    const was = court && court.on;
    if(r.court) court = {...r.court, at: Date.now()};
    if(!r.ok) rest(r.court ? 3000 : 30000);
    if(r.early) rest(r.early);
    if(court && court.on !== was) emit({t: "judge", on: court.on, left: court.left, grace: court.grace});
    if(claiming){ if(r.claimed && !r.claimed[seat]) claiming = false; else return; }
    const why = r.foe ? sess.hear(r.foe) : null;
    if(why) emit({t: "judge-parted", why});
    /* the other phone holds moves this page lost: it is never let go to make them again differently, unless the judge has ruled that the game stands here */
    if(why || r.stands) short = r.stands ? r.stands.n > sess.seq() : true;
    if(!(r.recorded && r.recorded[seat]) && (why || r.parted || (r.claimed && r.claimed[foe]))) return claim(true);
    if(court && court.on === seat) Promise.resolve().then(look);       /* once this answer is put away */
  }
  /* A PHONE THAT MAY NOT MOVE. Its session waits for the other phone's word on who is ahead (net.js), and at a ranked table its own clock runs meanwhile. A page that
     came back tells the judge where it stands (the other phone is poked, and shows what it has beyond that), a second time shortly before the end, and is let go
     after `back`; at once when the judge is timing this very move, for then nobody holds a later one. With a line that answers and still never lets it be ready: `lag`,
     and from the third time in one move the line is not listened to. A page told that moves of its own are missing (`short`) waits for the line that brings them. */
  function lone(sess, now){
    const st = sess.status(), up = x.up();
    if(st === "ready"){ idleAt = null; back = short = false; return; }
    if(st === "diverged" || short) return;
    if(idleAt == null || up !== idleUp){ idleAt = now; idleUp = up; retold = 0; }
    const run = now - idleAt, sure = court && court.on === seat && court.n === sess.seq() && !up, wait = sure ? 0 : up ? J.lag : back ? J.back : J.soon;
    if(run >= wait){ if(idles.n !== sess.seq()) idles = {n: sess.seq(), k: 0}; if(sess.alone(++idles.k >= 3)){ idleAt = null; back = false; } return; }
    if(back && !up && retold < (run >= wait - J.tell ? 2 : run >= J.soon ? 1 : 0)){ retold++; ask({}); }
  }
  function look(){
    if(dead || done || asking) return;
    const sess = x.sess(), now = Date.now(), slept = lastBeat && now - lastBeat > J.slept;
    if(!sess || !sess.stand) return;
    if(claiming){ if((sess.state() || {}).over || sess.seq() === claimed) return; claiming = false; if(clmT){ clearTimeout(clmT); clmT = null; } }      /* the game went on after all */
    lastBeat = now;
    if(slept) return void ask();
    lone(sess, now); if(asking) return;
    const g = sess.state(), c = sess.clock(), on = c && c.now ? c.now.seat : null, ms = sess.ms(), out = on === seat && sess.pending();
    stepAt = out ? stepAt || now : null;
    if(now < notBefore) return;
    if(court && court.on === seat){
      const moved = sess.seq() > court.n || (out && sess.seq() === court.n);
      if(!moved && saidLeft === court.n) return;
      if(!moved) saidLeft = court.n;
      return void ask({left: moved ? 0 : mineLeft(c, ms / 1000), call: moved && !!out});
    }
    if(!g || g.over || on == null) return;
    if(court && court.on === foe){
      if(sess.seq() > court.n) return void ask({});                    /* it moved, over the line: say so, and its clock stops */
      if(now - court.at >= court.left + court.grace + 500) ask();
      return;
    }
    if(stepAt && !x.up() && now - stepAt >= J.soon && eager !== sess.seq()){ eager = sess.seq(); return void ask({}); }
    if(on === foe ? ms >= (allowed(c) + J.slack) * 1000 : stepAt && now - stepAt >= J.step) return void ask({call: true});
    const belt = srv.listening && srv.listening() ? J.belt : J.blind;
    if(ms >= belt && now - askedAt >= belt) ask();
  }
  /* the server says "look". With the line down the other phone may be asking what this one has beyond its own: shown once a move */
  const poked = () => { const s = x.sess(); ask(s && !x.up() && shownAt !== s.seq() ? {} : undefined); };
  function watch(){ if(dead || beat || !srv.call) return; offPoke = srv.onPoke ? srv.onPoke(poked) : null; beat = setInterval(look, J.every); if(beat.unref) beat.unref(); }
  return {pin, verify, verified: () => verified, record, claim, watch, court: () => court, heard: r => { const s = x.sess(); if(s && !dead) heard(s, r); },
    stop(){ dead = true; if(recT){ clearTimeout(recT); recT = null; } halt(); }};
}
return {line};
});
