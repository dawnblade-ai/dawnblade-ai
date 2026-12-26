/* ============================================================
   ui/settle.js — DawnUISettle: WHAT A LEAN RANKED SEAT TELLS THE SERVER (M13 S5c, A(3); out of ui/session.js at B3).
   The game is played phone to phone; the server (server/referee.js "THE LEAN RANKED TABLE") hears five things from each seat, all sent here
   over `srv`, the seat it holds (engine/servertable.js `open({lean})`):

     line({srv, seat, L, K, lob(), sess(), up(), match(), deckSeed(), fault(why), emit(e), tune?}) ->
       pin(k, then)    this seat's deck commitment and its public key, BEFORE the foe is shown them (`then`)
       verify(then)    the foe's commitments and key as this lobby holds them must be the ones the SERVER holds
       verified()
       record(rec)     the record, once both decks are open; asked again until the server has settled the game
       watch()         THE JUDGE'S CLOCK (B4, engine/court.js), from the first move on: see below
       claim()         the other phone never opened its deck: this seat's HALF record; the server forfeits a seat that stays silent
       stop()

   WHAT `watch` DOES, and nobody taps anything:
     the game waits on the OTHER phone, and its rope, its candles and ten seconds are gone      -> call the judge
     this phone's own move has gone unanswered for fifteen                                      -> show the server the move; the other phone owes the answer
     the server says the clock runs on THIS phone                                               -> its move at once if it has one, else how much of its time is left
     the server passes on what the other phone has shown                                        -> play it (net.js `hear`), so a cut line stops nobody
     the two games cannot both be right                                                         -> this seat's half record: the server replays both
   A dropped line is no reason to call: the rope goes on burning meanwhile. An honest game makes no call at all (drilled). The server says "look" on this
   seat's channel; a phone that may have missed it (its channel is down, or one decision has run long) asks by itself, and so does a page that slept.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory();
  else root.DawnUISettle = factory();
})(typeof self !== "undefined" ? self : this, function(){

function line(x){
  const {srv, seat, L, fault, emit} = x, foe = 1 - seat;
  const J = {every: 1000, slack: 10, step: 15000, belt: 90000, blind: 45000, slept: 15000, limit: null, ...(x.tune || {})};
  let pinning = false, verifying = false, verified = false, dead = false, recT = null, clmT = null;
  const seedC = () => seat === 0 ? x.lob().seedC : undefined;

  /* the server takes this seat's commitment, then the foe is shown it (a refusal or no answer: the table cannot be played) */
  function pin(k, then){
    if(pinning || dead) return;
    pinning = true;
    srv.commit(k.msg.c, seedC(), k.msg.pk, x.lob().heroes).then(r => {
      if(dead) return;
      if(!r.ok) return fault(k.msg.pk ? "The server would not take this seat's deck commitment (" + r.refused + ") — leave and look for another game."
        : "This browser cannot sign a ranked game. Open Dawnblade in Safari or Chrome and look for another game.");
      then();
    }, e => { if(!dead) fault("Could not reach the server to commit this seat's deck — leave and look for another game."); });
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
      fault("The other phone showed this table a deck the server never saw — this ranked game cannot be played. Leave and look for another.");
    }, e => { verifying = false; if(!dead) fault("Could not reach the server to check the other player's deck — leave and look for another game."); });
  }
  /* the record goes to the server once; a seat that records first asks again (the same bytes) until the server has settled the game or the
     lone-record wait is over — each answer is the server's whole account, so the end screen hears the result either way */
  function record(rec, tries){
    if(dead) return;
    tries = tries || 0;
    srv.submit(rec).then(r => {
      if(dead) return;
      if(r.ok && r.waiting){
        const left = Number.isFinite(r.wait) ? Math.max(0, r.wait) : 120000, soon = [2000, 4000, 8000][tries];
        recT = setTimeout(() => { recT = null; record(rec, tries + 1); }, soon != null && soon < left ? soon : left + 500);
        return emit({t: "record", state: "waiting"});
      }
      emit(r.ok ? {t: "record", state: r.disputed ? "disputed" : "settled"} : {t: "record", state: "refused", why: r.refused});
    }, e => { if(!dead) emit({t: "record", state: "failed", why: (e && e.why) || "unavailable"}); });
  }
  /* this seat's HALF record (its own deck seed; the foe's as the lobby holds it), asked again until the server settles. `now`: the judge wants it in the middle of
     a game; without it a line that is back stops the asking. It carries what only this phone holds: the other's newest signed head (net.js `proof`) */
  let claiming = false, claimed = -1;
  function claim(now){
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
  const rest = ms => { notBefore = Math.max(notBefore, Date.now() + ms); };
  function finish(r){ if(done) return; done = true; halt(); emit({t: "record", state: r.disputed ? "disputed" : "settled", claim: true}); }
  function halt(){ if(beat){ clearInterval(beat); beat = null; } if(offPoke){ offPoke(); offPoke = null; } if(clmT){ clearTimeout(clmT); clmT = null; } }
  /* the seconds the open decision may last at most: what is left of the rope, the candles still there, the free two */
  const allowed = c => J.limit != null ? J.limit : x.K.T.FREE + c.now.spent + c.now.left + (c.light ? 0 : c.seats[c.now.seat].candles * x.K.T.CANDLE);
  /* what this phone still has of its own time. At a table without a rope it has as much as the judge will believe */
  const mineLeft = (c, secs) => !c || !c.now || c.now.seat !== seat ? 0 : c.rope ? Math.max(0, Math.ceil(allowed(c) - secs)) : 165;
  async function ask(word){
    if(dead || done || !srv.call) return;
    if(asking){ again = true; return; }
    asking = true;
    try {
      const sess = x.sess(), st = word ? await sess.stand() : null;
      if(dead || done) return;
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
    if(!(r.recorded && r.recorded[seat]) && (why || r.parted || (r.claimed && r.claimed[foe]))) return claim(true);
    if(court && court.on === seat) Promise.resolve().then(look);       /* once this answer is put away */
  }
  function look(){
    if(dead || done || asking) return;
    const sess = x.sess(), now = Date.now(), slept = lastBeat && now - lastBeat > J.slept;
    if(!sess || !sess.stand) return;
    if(claiming){ if((sess.state() || {}).over || sess.seq() === claimed) return; claiming = false; if(clmT){ clearTimeout(clmT); clmT = null; } }      /* the game went on after all */
    lastBeat = now;
    if(slept) return void ask();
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
    if(on === foe ? ms >= (allowed(c) + J.slack) * 1000 : stepAt && now - stepAt >= J.step) return void ask({call: true});
    const belt = srv.listening && srv.listening() ? J.belt : J.blind;
    if(ms >= belt && now - askedAt >= belt) ask();
  }
  function watch(){ if(dead || beat || !srv.call) return; offPoke = srv.onPoke ? srv.onPoke(() => ask()) : null; beat = setInterval(look, J.every); if(beat.unref) beat.unref(); }
  return {pin, verify, verified: () => verified, record, claim, watch, court: () => court,
    stop(){ dead = true; if(recT){ clearTimeout(recT); recT = null; } halt(); }};
}
return {line};
});
