/* ============================================================
   ui/parley.js — DawnUIParley: A RANKED TABLE BEFORE ITS DEAL, THIS PHONE'S HALF (B7c, docs/MULTIPLAYER.md "B7c as built"). On demand, with the two-phone
   modules (ui/lazy.js, group "net"). engine/parley.js is the rule, server/referee.js `opSit` and `opSay` the server's half, ui/nettable.js the lobby itself.

     table({env, srv, seat, key, L, P, HD, lob(), up(), waiting(), post(frame), met(hello) -> why | null, hear(m) -> taken?, seated(), auto(), keep(), over(r), emit(e), fault(why), saved?, tune?}) ->
       say(m) · take(frame) · again()     this phone's word, signed into its list and sent · one from the other phone · all of its own once more
       show()          the page is in front: only now may it sit down (a search that waits behind another game costs nobody anything)
       counts()        both have sat and nothing is dealt or decided: whoever leaves now loses
       words() · saved()     both lists, for the server's commit · what the kept slot holds
       dealt()         the deal's own words to the server, asked for before the first `call` or `claim` of the game (ui/settle.js)
       spent()         ms this seat has owed its word · judge() -> {on, n: seconds} | null
       ready() · stop() · quit() · answer(r)
     judged(net, foe) -> {label, text} | null        what the coin and the draft's board say about time
     Leave {name, onLeave, onStay}                   "Leave this ranked game?"

   NOBODY TAPS ANYTHING for the judge, as in the game (ui/settle.js): the other phone owes a word and its time and ten seconds more are gone -> called; the judge
   times THIS phone -> its word at once, or how much of its time is left; no line -> its words go through the server, and the other's come from there. An honest
   lobby on a line that holds sends the server two words, `sit` from each phone.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIParley = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

function table(x){
  const {srv, seat, key, P, HD, L, env} = x, foe = 1 - seat, J = {every: 1000, sit: 3000, soon: 3000, slack: 10000, ask: 15000, auto: 6000, scale: 1000, ...(x.tune || {})};
  const own = x.saved ? x.saved.own.slice() : [], his = x.saved ? x.saved.his.slice() : [], sign = HD.signer(key.jwk, env), buf = new Map();
  let chain = Promise.resolve(), reading = false, met = !!x.saved, shown = !x.wait, sat = !!x.saved, sitting = false, sitAt = 0, up = false, dead = false, over = false, ready = false;
  let got = [0, 0], court = null, asking = false, more = null, notBefore = 0, askedAt = 0, saidLeft = null, eager = -1, beat = null, off = null, last = 0;
  const since = {n: [-1, -1], t: [0, 0]};      /* since when each seat has owed the word it owes */
  const pk = () => { const c = srv.lean().commits, l = x.lob(); return (c && c.pks && c.pks[foe]) || (l && l.pks && l.pks[foe]) || null; };
  const rest = ms => { notBefore = Math.max(notBefore, Date.now() + ms); };

  /* ---- the words ---- */
  function out(w, i, still){
    chain = chain.then(async () => {
      if(!w.g){ w.g = await sign(P.text(srv.code, seat, i, w.m)); x.keep(); }
      if(!dead && !still) try { x.post({m: w.m, i, g: w.g}); } catch(e){}
    }).catch(() => {});
  }
  if(x.saved) own.forEach((w, i) => { if(!w.g) out(w, i, true); });      /* the page went away between the word and its signature */
  function say(m){ own.push({m, g: null}); x.keep(); out(own[own.length - 1], own.length - 1); }      /* on this phone before the other one hears it */
  const again = () => own.forEach((w, i) => out(w, i));
  function take(f){
    if(dead || !f || !f.m) return;
    if(f.m.t === "more") return again();
    if(!Number.isInteger(f.i) || f.i < his.length || f.i >= P.WORDS_MAX || typeof f.g !== "string") return;
    buf.set(f.i, {m: f.m, g: f.g});
    if(f.i === 0 && !met){ const why = x.met(f.m); if(why) return x.fault(why); met = true; sit(); }
    read();
  }
  /* each in its place, once its signature fits and the lobby takes it: a word that does not is not kept, and stays owed */
  async function read(){
    if(reading) return; reading = true;
    try {
      for(let w; !dead && pk() && (w = buf.get(his.length));){
        const i = his.length; buf.delete(i);
        if(!await HD.verify(pk(), P.text(srv.code, foe, i, w.m), w.g, env) || w.m.seat !== foe || i !== his.length) continue;
        his.push(w); if(!x.hear(w.m)) his.pop();
      }
    } finally { reading = false; }
  }

  /* ---- sitting down ---- */
  function sit(){
    if(dead || sitting || up || !met || !shown) return;
    sitting = true; sitAt = Date.now();
    srv.sit(key.pk).then(r => {
      sitting = false; if(dead) return;
      if(r.result || r.disputed) return finish(r);
      if(!r.ok) return x.fault("The server would not seat this phone (" + r.refused + ").");
      sat = true; seated();
    }, () => { sitting = false; });
  }
  function seated(){ if(up || dead || !sat || !pk()) return; up = true; x.seated(); read(); }
  const counts = () => up && !over && !dead && !x.dealing();

  /* ---- the judge's clock ---- */
  function finish(r){ if(over) return; over = true; halt(); x.over(r); }
  function halt(){ if(beat){ clearInterval(beat); beat = null; } if(off){ off(); off = null; } }
  const beyond = () => [0, 1].map(s => { const l = s === seat ? own : his, from = Math.min(got[s], l.length); return {from, ws: l.slice(from).filter(w => w.m.t !== "deckr").map(w => ({m: w.m, g: w.g}))}; });      /* a deck opened after the game is the record's to carry */
  const held = () => [0, 1].map(s => (s === seat ? own : his).length);
  async function ask(word){
    if(dead || over) return;
    if(asking){ more = word || more; return; }
    asking = true;
    try { await chain; const r = await srv.say({...(word ? {words: beyond(), ...word} : {}), have: held()}); askedAt = Date.now(); answer(r); }
    catch(e){ rest(3000); } finally { asking = false; }
    if(more){ const w = more; more = null; ask(w); }
  }
  function answer(r){
    if(!r || dead || over) return;
    if(r.result || r.disputed) return finish(r);
    if(Array.isArray(r.have)) got = r.have;
    if(r.ready) ready = true;
    if(!r.ok && r.refused !== "gap") rest(r.court ? 3000 : 15000);
    if(r.early) rest(r.early);
    if(r.court){ const was = court && court.on; court = {...r.court, at: Date.now()}; if(court.on !== was) x.emit({t: "judge", on: court.on, left: court.left, grace: court.grace}); }
    seated();
    if(r.foe && Array.isArray(r.foe.ws)) r.foe.ws.forEach((w, k) => take({m: w.m, i: r.foe.from + k, g: w.g}));
  }
  function look(){
    if(dead || over || x.dealing()) return;
    const now = Date.now(), slept = last && now - last > 15000; last = now;
    if(!up){ if(met && now - sitAt >= J.sit) sit(); return; }
    const lob = x.lob(), owes = P.owing(lob), n = [seat === 0 ? own.length : his.length, seat === 1 ? own.length : his.length], secs = P.most(lob) * J.scale;
    [0, 1].forEach(s => { const at = owes.indexOf(s) >= 0 ? n[s] : -1; if(since.n[s] !== at){ since.n[s] = at; since.t[s] = now; } });
    const mine = owes.indexOf(seat) >= 0, spent = mine ? now - since.t[seat] : 0;
    /* a word nobody says is said by the clock: the throw and the call here, the draft's by its board (with the hero that is marked) and the Sideboard's by its own page (as it stands), and here if there is no page */
    if(mine && secs && x.waiting() && spent >= secs + (/^(draft|board)$/.test(x.waiting()) ? J.auto : 0)) return x.auto();
    if(asking) return;
    if(slept) return void ask();
    if(now < notBefore) return;
    if(court && court.on === seat){
      const moved = own.length > court.n;
      if(moved ? got[seat] < own.length : saidLeft !== court.n){ if(!moved) saidLeft = court.n; return void ask({left: mine && !moved ? Math.max(0, Math.ceil((secs - spent) / 1000)) : 0}); }
    }
    /* no line: what this phone has said is shown to the server, and what the other one said comes back */
    if(!x.up()){
      if(got[seat] < own.length && eager !== own.length && now - Math.max(since.t[foe], 0) >= J.soon){ eager = own.length; return void ask({}); }
      if(now - askedAt >= J.ask) return void ask();
    }
    if(court && court.on === foe){ if(now - court.at >= court.left + court.grace + 500 || his.length > court.n) ask(his.length > court.n ? {} : undefined); return; }
    if(!mine && owes.indexOf(foe) >= 0 && now - since.t[foe] >= secs + J.slack) ask({call: true});
  }
  const poked = () => { if(!up) return void (met && sit()); ask(got[seat] < own.length ? {} : undefined); };
  function start(){ if(beat || dead) return; off = srv.onPoke ? srv.onPoke(poked) : null; beat = setInterval(look, J.every); if(beat.unref) beat.unref(); }

  async function dealt(){

    if(ready) return {ok: true};
    await chain;
    let r = await srv.say({words: beyond(), have: held()});
    if(r.refused === "gap"){ got = r.have; r = await srv.say({words: beyond(), have: held()}); }
    if(r.ok && !r.result && !r.disputed){ if(r.have) got = r.have; ready = r.ready === true; if(!ready) return {ok: false, refused: "not-dealt"}; }
    return r;
  }
  start();
  return {
    say, take, again, answer, dealt, counts, seated: () => up, here: () => met, words: async () => { await chain; return [0, 1].map(s => ({from: 0, ws: (s === seat ? own : his).map(w => ({m: w.m, g: w.g}))})); },
    show(){ if(!shown){ shown = true; sit(); } }, saved: () => ({own, his}), resume(){ sat = true; seated(); }, accuse: async () => { await chain; answer(await srv.say({words: beyond(), have: held()})); },
    spent: () => since.n[seat] >= 0 ? Date.now() - since.t[seat] : 0, left: () => { const s = P.most(x.lob()) * J.scale; return since.n[seat] >= 0 && s ? Math.max(0, Math.ceil((s - (Date.now() - since.t[seat])) / 1000)) : null; },
    judge: () => !counts() || !court || court.on === null || (court.on === seat ? own.length : his.length) > court.n ? null : {on: court.on, n: Math.max(0, Math.ceil((court.left + court.grace - (Date.now() - court.at)) / 1000))},
    stop(){ dead = true; halt(); }, halt,
    /* getting up: said at once, so the other player does not sit through two minutes of silence. Three tries; after that the judge's clock says the same */
    quit(){ if(over) return; over = true; halt(); const go = k => srv.say({quit: true}).then(null, () => { if(k) setTimeout(() => go(k - 1), 1500); }); go(2); }
  };
}

const mmss = n => Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
function judged(net, foe){
  const t = net && net.table ? net.table() : null; if(!t || !t.counts()) return null;
  const j = t.judge(); if(!j) return null;
  return j.on === net.seat ? {label: "The judge is timing you", text: mmss(j.n), say: "The judge is timing you: " + mmss(j.n) + ". When it runs out, the game is lost."}
    : {label: "The judge is timing " + foe, text: mmss(j.n), say: "The judge is timing " + foe + ": " + mmss(j.n) + ". If they are not back in time, you win."};
}
function Leave(p){
  const html = root.htmPreact.html, M = root.DawnUIMenu;
  return html`<div class="bellwrap"><div class="scrim full" data-b="scrim" onClick=${p.onStay}></div><div class="sheet bell mn" role="alertdialog" aria-modal="true" aria-label="Leave this ranked game?" ref=${M && M.dlg}><span class="grab"></span>
    <h2>Leave this ranked game?</h2><p>${"You both sat down, so the game counts. If you leave now you lose it, and " + p.name + " wins."}</p>
    <div class="brow"><button class="btn sec" data-tap data-b="rk-leave" onClick=${p.onLeave}>Leave and lose</button><button class="btn" data-tap data-b="rk-stay" onClick=${p.onStay}>Stay</button></div></div></div>`;
}
return {table, judged, Leave};
});
