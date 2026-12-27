/* ============================================================
   ui/round.js — DawnUIRound: ANOTHER ROUND BETWEEN TWO PHONES (B6c, v9.48; docs/MULTIPLAYER.md "B6c as built"). On demand, with the two-phone modules
   (ui/lazy.js, group "net"). A game is one surface (ui/nettable.js); THE PAIR is what outlives it: the line, the score, and what each player wants next.

     make({seat, code, rules, saved?}) -> pair
       ask(true|false)      this player wants another round, or takes it back      ready()   both do: the name of the round to come, else null
       begin()              the round starts under that name (`tag()`); its lobby opens by `terms()`: {chooser, held}
       finish(end)          a game is over: {winner: seat|null, how, heroes, chooser}. Counted once
       route(frame) · status(s) · set(face)   the channel's one listener; `face` is the surface of the moment: {frame(f), status(s), undone(), behind(end)}
       leave() · info() · on(fn) · state()

   A ROUND HAS A NAME: "<the host's number>.<the guest's number>", each drawn afresh whenever its player says yes. Every frame of that round carries it, so a word
   from another round is never taken for this one's. A page that was loaded again comes back with no number or a new one, and then the round the other phone is in is
   no round any more: both stand between two games again (`undone`). A game only one phone has is not a game.
   THE WORD {n, w, id, e} is said on every change and on every new line; n is the game played now or next, e how the last one ended. A phone that never heard its game's
   last move is told so by the other's word (`behind`).
   WHO STARTS. The tournament rules, 3.3: "If it is not the first game of a match, the Player who lost the previous game of the match is the Player who chooses; or if the
   previous game ended in a draw, the same Player as the previous game chooses." Here it holds for every further round, a new match too (**CEO**: a house rule).
   A table whose own rule says who starts (`first` in the sheet) keeps that rule.
   WHO MAY BRING ANOTHER HERO: the sheet's `next`: anybody, the loser alone, nobody. Inside a best of three only the loser ever may, and only where the sheet says "loser".
   The lobby refuses the rest (`held`, engine/lobby.js).
   THE LINE'S SECRETS are the first game's for the whole evening: they are made of what only these two phones saw, and changing them mid-way could leave each phone
   listening for the other's old ones. They stand in the kept slot (ui/friend.js) and nowhere else.
   Nothing here is a record: each game goes in the history by itself, the match is only said.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIRound = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var ID = /^[0-9a-f]{12}$/, HOW = /^[a-z][a-z -]{0,23}$/, SOON = 4000;
var newId = function(){ var a = new Uint8Array(6), c = root.crypto || (typeof globalThis !== "undefined" && globalThis.crypto); if(c && c.getRandomValues) c.getRandomValues(a); else for(var i = 0; i < 6; i++) a[i] = Math.floor(Math.random() * 256);
  return Array.prototype.map.call(a, function(b){ return (b + 256).toString(16).slice(1); }).join(""); };
/* the other phone's word, a stranger's text: one of these shapes, or nothing was said */
function readWord(m){
  if(!m || typeof m !== "object") return null;
  if(m.left === true) return {left: true};
  if(!Number.isInteger(m.n) || m.n < 1 || m.n > 999 || typeof m.w !== "boolean" || !(m.w ? typeof m.id === "string" && ID.test(m.id) : m.id == null)) return null;
  var e = m.e == null ? null : m.e;
  if(e && !((e.winner === 0 || e.winner === 1 || e.winner === null) && typeof e.how === "string" && HOW.test(e.how))) return null;
  return {n: m.n, w: m.w, id: m.w ? m.id : null, e: e ? {winner: e.winner, how: e.how} : null};
}

function pairOf(o){
  var me = o.seat, foe = 1 - me, was = o.saved || null, R = function(){ return pair.rules || {}; };
  var s = was ? {n: was.n, won: was.won.slice(), match: was.match.slice(), last: was.last || null, keys: was.keys || null} : {n: 1, won: [0, 0], match: [0, 0], last: null, keys: null};
  var key = was && was.key || null, open = !!(was && was.open), mine = {w: !!key, id: key ? key.split(".")[me] : null}, theirs = {n: 0, w: false, id: null};
  var gone = false, link = null, face = null, queue = [], undone = false, subs = [], from = null;   /* from: what the round now played was begun by, and the score it was begun at */
  var tell = function(){ subs.slice().forEach(function(f){ f(); }); };
  var send = function(m){ try { if(pair.ch) pair.ch.send({ch: "again", m: m}); } catch(e){} };
  var word = function(){ if(s.n > 1) send({n: s.n, w: mine.w, id: mine.id, e: open && s.last ? {winner: s.last.winner, how: s.last.how} : null}); };
  var decided = function(){ return s.match[0] >= 2 ? 0 : s.match[1] >= 2 ? 1 : null; };
  var inMatch = function(){ return R().rounds === 3 && !!s.last && decided() == null; };
  var ready = function(){ return open && !gone && mine.w && theirs.w && theirs.n === s.n ? (me === 0 ? mine.id + "." + theirs.id : theirs.id + "." + mine.id) : null; };
  function terms(){
    if(!open && from) return from.terms;
    var l = s.last; if(!l) return {chooser: null, held: [null, null]};
    var lost = l.winner == null ? null : 1 - l.winner, r = R(), all = r.next === "same" || inMatch();
    return {chooser: r.first === "throw" ? (lost == null ? l.chooser : lost) : null,
      held: [0, 1].map(function(i){ return all && !(r.next === "loser" && i === lost) || r.next === "loser" && i !== lost ? l.heroes[i] : null; })};
  }
  function hear(m0){
    var m = readWord(m0); if(!m || gone) return;
    if(m.left){ if(!open && !(face && face.lobby && face.lobby())) return; gone = true; theirs = {n: 0, w: false, id: null}; if(!open) undo(); if(face && face.left) face.left(); return tell(); }
    if(m.n === s.n + 1 && !open){ if(face && m.e) face.behind(m.e); return; }
    if(m.n !== s.n) return;
    theirs = {n: m.n, w: m.w, id: m.id};
    if(!open && key && m.id !== key.split(".")[foe]) undo();
    tell();
  }
  function undo(){ open = true; key = null; if(from) s.match = from.match; from = null; if(face) face.undone(); else undone = true; }
  var pair = {
    ch: null, token: null, seat: me, code: o.code, rules: o.rules || null,
    on: function(f){ subs.push(f); return function(){ subs = subs.filter(function(x){ return x !== f; }); }; },
    tag: function(){ return key; }, open: function(){ return open; }, gone: function(){ return gone; }, link: function(){ return link; },
    keys: function(k){ if(k && !s.keys) s.keys = k; return s.keys; },
    ready: ready, terms: terms,
    ask: function(w){ if(!open || gone) return; mine = w ? {w: true, id: newId()} : {w: false, id: null}; word(); tell(); },
    begin: function(){ var k = ready(); if(!k) return null; from = {terms: terms(), match: s.match.slice()}; key = k; open = false; face = null; queue = []; if(decided() != null) s.match = [0, 0]; return k; },
    finish: function(e){
      if(open) return; open = true; key = null; from = null; mine = {w: false, id: null}; s.n++;
      var x = e.winner === 0 || e.winner === 1 ? e.winner : null; if(x != null){ s.won[x]++; s.match[x]++; }
      s.last = {winner: x, how: HOW.test(e.how || "") ? e.how : "life", heroes: e.heroes.slice(), chooser: e.chooser === 0 || e.chooser === 1 ? e.chooser : null};
      word(); tell();
    },
    set: function(f){ face = f; if(link) f.status(link); if(undone){ undone = false; return f.undone(); } queue.splice(0).forEach(function(x){ pair.route(x); }); },
    drop: function(f){ if(face === f) face = null; },
    status: function(x){ link = x; if(x === "connected") word(); if(face) face.status(x); tell(); },
    route: function(f){
      if(!f || typeof f !== "object") return;
      if(f.ch === "again") return hear(f.m);
      if((f.a || null) === key && !open){ if(face) face.frame(f); else queue.push(f); return; }
      if(open && f.a && f.a === ready()) return queue.push(f);
      if(open && face && face.old && (f.a || null) === face.old()) face.frame(f);          /* the last words of the game that is over: both decks are still being opened */
    },
    leave: function(early){ if(s.n > 1 || early) send({left: true}); gone = true; },   /* early: a draft of their first game (B7b) */
    /* what the kept slot remembers (ui/friend.js) */
    state: function(){ return {n: s.n, won: s.won, match: s.match, last: s.last, keys: s.keys, open: open, key: key}; },
    info: function(){
      var t = terms(), r = R(), own = r.heroes === "own" || (r.heroes === "same" && me === 0);
      return {n: s.n, won: [s.won[me], s.won[foe]], match: [s.match[me], s.match[foe]], rounds: r.rounds || 1, within: inMatch(), decided: decided() == null ? null : decided() === me ? 0 : 1, last: s.last,
        open: open, mine: mine.w, theirs: theirs.w && theirs.n === s.n, gone: gone, far: link !== "connected", ready: !!ready(), hero: open && !gone && own && t.held[me] == null, draft: r.heroes === "draft", chooses: t.chooser == null ? null : t.chooser === me ? 0 : 1};
    }
  };
  return pair;
}

/* ---- the words ---- */
function score(i, name){
  var a = i.match[0], b = i.match[1];
  if(!i.last) return null;
  if(i.rounds === 3){
    if(i.decided != null) return (i.decided === 0 ? "You won" : name + " won") + " the match " + Math.max(a, b) + " to " + Math.min(a, b) + ".";
    if(a === 1 && b === 1) return "One game each. The next one decides.";
    return a === b ? "Best of three. Nobody has won a game yet." : (a > b ? "You lead" : name + " leads") + " 1 to 0. Two games win the match.";
  }
  return "Tonight: you " + i.won[0] + ", " + name + " " + i.won[1] + ".";
}
function stand(i, name){
  if(i.gone) return name + " has left the table.";
  if(i.far) return name + "\u2019s phone is away. The table waits for it.";
  if(i.theirs && !i.mine) return name + (i.within ? " is ready for the next game." : " wants another round.");
  if(i.mine) return "Asking " + name + ".";
  return i.chooses == null ? null : i.draft ? (i.chooses === 0 ? "You have the first call" : name + " has the first call") + " in the next draft." : i.chooses === 0 ? "You choose who starts the next one." : name + " chooses who starts the next one.";
}
/* the result's buttons and the page's: {main, busy, alt: null|{id, label}} */
function acts(i, name){
  return {main: i.gone ? "New table" : i.mine ? "Asking " + name + "\u2026" : i.within ? "Next game" : "Another round", busy: i.mine && !i.gone,
    alt: i.mine && !i.gone ? {id: "unask", label: "Not yet"} : i.hero ? {id: "hero", label: "Another hero"} : null};
}
/* BETWEEN TWO GAMES, without a result behind it: a page that was loaded again, or a round one phone never got. p: {pair, name, why, onNext, onHero, onLeave, onNew} */
function Between(p){
  var html = root.htmPreact.html, i = p.pair.info(), a = acts(i, p.name), T = root.DawnUIFlow.Thumb, st = stand(i, p.name), sc = score(i, p.name);
  return html`<div class="scr hs-page" data-b="between"><div class="frame">
    <div class="hdr"><h1><span class="sub">${"Table " + p.pair.code}</span>${"You and " + p.name}</h1></div>
    <div class="hbody">${i.last ? html`<div class="rscore" aria-hidden="true" data-b="round-count">${(i.rounds === 3 ? i.match : i.won).map(function(n, k){ return html`<div class=${k ? "o" : "y"}><b>${n}</b><span>${k ? p.name : "You"}</span></div>`; })}</div>` : null}
      <p class="hlead" data-b="round-score">${sc}</p>
      ${p.why ? html`<p class="hlead" role="alert" data-b="round-why">${p.why}</p>` : null}<p class="hlead" role="status" data-b="round-stand">${st}</p>
      ${a.alt ? html`<button class="btn sec" data-tap data-b=${"round-" + a.alt.id} onClick=${a.alt.id === "hero" ? p.onHero : function(){ p.pair.ask(false); }}>${a.alt.label}</button>` : null}</div>
    <div class="hfoot"><${T} onBack=${p.onLeave}><button class=${"btn" + (a.busy ? " dis" : "")} disabled=${a.busy} data-tap=${a.busy ? undefined : ""} data-b="rematch" onClick=${i.gone ? p.onNew : function(){ p.pair.ask(true); }}>${a.main}</button></${T}></div>
  </div></div>`;
}
return {make: pairOf, readWord: readWord, score: score, stand: stand, acts: acts, Between: Between, SOON: SOON};
});
