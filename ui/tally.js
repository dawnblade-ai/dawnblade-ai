/* ============================================================
   ui/tally.js — DawnUITally: THE COUNT (A1, v9.33; docs/AFTER-THE-GAME.md §2, §3). A finished game's record in, the numbers out.
   PURE: no page, no clock, no storage, and no opinion. Nothing here asks the AI, and no text is read to find a number: the game is dealt again
   (`DawnUIAgain.dealt`), replayed through `judge.reduce`, and the engine's own listener (`effects.EAR`) says each time damage is dealt, blocked,
   prevented or life is gained. What this file adds is who gets the credit.

   THE BOOKS BALANCE, and the drill holds them to it (test/tally.test.js), for each seat on each turn:
       sent = through + blocked + prevented + past + ally          the life a hero lost = through + own - gained, the pad's own figure
     through    life the other hero lost to it      past     what landed after they were already at 0      ally   what an ally took for its hero
     own        life a hero paid or cost itself (blood debt, its own effects): never the opponent's damage
     loose      a change of life nobody announced. It has never been seen; if it ever is, the sheet says so and names no card.

   WHO GETS THE CREDIT, by card name (red and yellow copies are one row, as a player says it):
     an attack's power is the attack's, bonuses and all: `extra` says how much was not printed on it
     WHO GAVE THE BONUS (A5, v9.37) stands beside it and is never added to a total, or it would be counted twice:
       gave    what a card added to other cards' damage (an attack's power, or an amp on arcane)      took    what it took off the other side's attacks
       got     what other cards added to this one's damage      a hit's `gifts` [{name, by, n}] says the same of one hit
       unnamed power that moved with nobody saying so, as `loose` is for life. Base power + the card's own text + every gift = the power that hit the wall
     a block is each defender's own number, and together never more than the attack had: gear first, then cards, then defense reactions
     an attack destroyed by its defender (phantasm) counts as sent and as stopped, by the strongest card that defended
     a prevention from a pool (Oasis Respite) goes to what filled the pool, the oldest first
     a token's damage on its victim's own turn (Bloodrot Pox) is its maker's
   A CARD USED left the hand or the arsenal because its owner used it: played, blocked with, pitched, or spent as a cost; or was played from another
   zone. A card the opponent's effect took is `lost`, one put back is neither.
   A GAME BETWEEN TWO PHONES (v9.42) is counted from the copy this phone played on: `start` is its own first state, in which the other hand, deck and arsenal have
   no names, so nothing the other player kept to themself can come out of it. What a card did is public the moment it does it, and the two phones count the same
   (test/tally-friend.test.js). A card that only went from one hidden place to another is not counted: nobody at this phone saw it used.
     count(rec, env, start?) -> {turns, seats: [seat, seat], over, turn, life, loose, line: [{i, life}] each change of either life}   left(g, seat, env)   per(x, n)
     brief(c) -> {d, b, h, by}: what the record keeps of a game (ui/circuit.js `number`): damage dealt and blocked, the biggest hit that landed and whose it was
     mine(c)  the count of a phone that sat in seat 1, turned round: seat 0 is the reader everywhere on the page
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUITally = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){
"use strict";

/* "Mandible Claw — ability", "Kano — hero power": "Debilitate — crush": the card is what stands before the dash */
function plain(s){ return String(s || "").replace(/\s+[—-]\s+(?:ability|hero power|crush)$/i, ""); }
function rxName(s){ return plain(String(s || "").replace(/\s+(?:—\s+defend\s+)?\d+$/, "").replace(/\s+\(arsenal\)$/, "")); }
function held(sd){
  var m = new Map();
  (sd.hand || []).forEach(function(c){ if(c) m.set(String(c.uid), c); });
  if(sd.arsenal) m.set(String(sd.arsenal.uid), sd.arsenal);
  return m;
}
function inZone(z, u){ return (z || []).some(function(x){ var c = x && x.card ? x.card : x; return !!c && String(c.uid) === u; }); }
function freshSeat(){
  return {sent: 0, through: 0, blocked: 0, prevented: 0, past: 0, ally: 0, gained: 0, own: 0, arcane: 0,
    attacks: 0, turns: 0, used: 0, played: 0, pitched: 0, blockedWith: 0, spent: 0, lost: 0, pitch: 0, floated: 0, secs: 0, gave: 0, took: 0, rows: {}};
}
function freshCell(){ return {sent: 0, through: 0, blocked: 0, prevented: 0, past: 0, ally: 0}; }

/* a card as the sheet draws it */
function faceOf(c){ return Object.assign({name: plain(c.name), pitch: c.pitch | 0, img: c.img || c.dbImg || null}, c.hz ? {hz: true} : null); }

function count(rec, env, start){
  env = env || root;
  var J = env.DawnJudge, EAR = env.DawnEffects.EAR, A = env.DawnAnnounce, AG = env.DawnUIAgain;
  var g = start || AG.dealt(rec, env), seats = [freshSeat(), freshSeat()], turns = [], loose = [0, 0], faces = {}, choices = [];
  var book = ledger(), unnamed = [0, 0], pools = [{}, {}], waits = [], floating = [0, 0], raw = [0, 0], i = 0, begin = 0, from = {}, line = [{i: 0, life: [g.sides[0].hp | 0, g.sides[1].hp | 0]}];

  /* the pictures: every card of both decks, then a token the first time it is named */
  g.sides.forEach(function(sd){ Object.keys(sd).forEach(function(k){ [].concat(sd[k] || []).forEach(function(x){ var c = x && x.card ? x.card : x; if(c && c.name && c.uid != null) know(c); }); }); });
  function know(c){ var n = plain(c.name); if(!faces[n] || !faces[n].img && (c.img || c.dbImg)) faces[n] = faceOf(c); return n; }
  function row(s, name, g0, g1){
    var n = plain(name) || "Something";
    if(!faces[n]) [g0, g1].forEach(function(q){ if(q) q.sides.forEach(function(sd){ (sd.board || []).concat(sd.gear || []).forEach(function(b){ var c = b && b.card ? b.card : b; if(c && plain(c.name) === n) know(c); }); }); });
    var R = seats[s].rows;
    return R[n] || (R[n] = {name: n, face: faces[n] || {name: n, pitch: 0, img: null}, sent: 0, through: 0, extra: 0, blocked: 0, prevented: 0, gained: 0,
      attacks: 0, hits: 0, played: 0, blocks: 0, pitched: 0, pitch: 0, spent: 0, lost: 0, gave: 0, took: 0, got: 0});
  }
  function turnOf(q){
    var t = q.turn | 0, last = turns[turns.length - 1];
    if(!last || last.turn !== t){ last = {turn: t, who: q.turnPlayer | 0, seat: [freshCell(), freshCell()], hits: [], life: null, at: null}; turns.push(last); seats[last.who].turns++; }
    return last;
  }

  /* what other cards added to (or took off) one card's damage; `r` is that card's row, and a card's gift to itself is its own text */
  function given(list, name, r, p, q){
    var out = [];
    list.forEach(function(x){
      var n = plain(x.src); if(!x.n || !n || n === name) return;
      var g1 = row(x.by, n, p, q); if(x.n > 0){ g1.gave += x.n; seats[x.by].gave += x.n; r.got += x.n; } else { g1.took -= x.n; seats[x.by].took -= x.n; }
      var was = out.filter(function(y){ return y.name === n && y.by === x.by && y.n > 0 === x.n > 0; })[0]; if(was) was.n += x.n; else out.push({name: n, by: x.by, n: x.n});
    });
    return out;
  }
  /* one record of damage, for the seat that sent it */
  function credit(T, by, to, name, e, r){
    var cell = T.seat[by], S = seats[by];
    ["sent", "through", "blocked", "prevented", "ally"].forEach(function(k){ var n = e[k] | 0; if(!n) return; cell[k] += n; if(k !== "blocked" && k !== "prevented") S[k] += n; });
    if(e.arcane) S.arcane += e.sent | 0;
    r.sent += e.sent | 0; r.through += e.through | 0; if(!e.attack) r.hits++;
    var h = {by: by, to: to, name: name, sent: e.sent | 0, through: e.through | 0, blocked: e.blocked | 0, prevented: e.prevented | 0, past: 0, ally: e.ally | 0, attack: !!e.attack, arcane: !!e.arcane, cell: cell, row: r,
      i: i, from: from[by + name] != null ? from[by + name] : begin, hp: raw[to]};   /* where in the record it landed, where it was played, and the life it was aimed at */
    T.hits.push(h);
    return h;
  }
  /* a prevention, for the seat that was spared; what a pool turned aside belongs to what filled it */
  function spare(to, e, p, q){
    var S = seats[to], n = e.n | 0; if(!n) return;
    S.prevented += n;
    if(e.src) row(to, e.src, p, q).prevented += n;
    else {
      var L = pools[to][e.pool] || [], left = n;
      if(e.pool === "arcShield"){ if(L.length) row(to, L[0].src, p, q).prevented += n; return; }   /* it stands against every source, it is not used up */
      while(left > 0 && L.length){ var d = Math.min(left, L[0].n); row(to, L[0].src, p, q).prevented += d; L[0].n -= d; left -= d; if(L[0].n <= 0) L.shift(); }
    }
  }

  function reduce(q, x){ var evs = []; EAR.fn = function(e){ evs.push(book.name(e, EAR.op)); }; try { return {out: J.reduce(q, x.a, x.s), evs: evs}; } finally { EAR.fn = null; } }

  var before = null;   /* the table as it stood before damage waited for a ward (J284): the token that dealt it may be gone when it lands */
  for(i = 0; i < rec.actions.length; i++){
    var x = rec.actions[i], prev = g.lean ? J.unreveal(g, x.a) : g, T = turnOf(prev);   /* on a phone's own copy the cards a move turns up get their names first, as the engine does it */
    if(!(prev.prompt && prev.prompt.ward)) before = null;
    if(!J.pendingOf(prev)) begin = i;   /* a play, its payment and its settling are one thing */
    /* a choice of the player's own: the move is theirs, no cost is being paid, and more than one is legal; "Play from here" sits down at one */
    if(!T.at && !g.lean && AG.isChoice(prev, x, env)) T.at = AG.choiceOf(i, prev, x, env);
    if(x.n) seats[x.s].secs += x.n;
    var ran = reduce(prev, x); EAR.fn = null;
    if(ran.out.error) throw new Error("the game could not be replayed (move " + (i + 1) + ")");
    var next = ran.out.state; if(!before && next.prompt && next.prompt.ward) before = prev;
    var hits = [], said = A.playedBy(prev, x.a, x.s, next);
    raw = [prev.sides[0].hp | 0, prev.sides[1].hp | 0]; if(said && said.card) from[x.s + plain(said.card.name)] = begin;
    ran.evs.forEach(function(e){
      var h = null, gifts = null;
      if(book.hear(e)) return;
      if(e.k === "atk" || e.k === "pop"){
        var name = know(e.card), r = row(e.by, name, prev, next), base = e.card.power | 0;
        r.attacks++; seats[e.by].attacks++; r.extra += Math.max(0, e.power - base);
        var sum = book.attack(e); unnamed[e.by] += Math.abs(sum.loose); gifts = given(sum.gifts, name, r, prev, next);
        if(e.k === "pop"){
          h = credit(T, e.by, e.to, name, {sent: e.power, blocked: e.power, attack: true}, r); if(gifts.length) h.gifts = gifts;
          var best = null, sd = prev.sides[e.to];
          (sd.hand || []).forEach(function(c){ if(c && e.wall.indexOf(c.uid) >= 0 && (!best || (c.power | 0) > (best.power | 0))) best = c; });
          seats[e.to].blocked += e.power; row(e.to, best ? best.name : "Something", prev, next).blocked += e.power;
          return;
        }
        var past = e.gone ? Math.max(0, e.power - e.blocked) : 0;
        h = credit(T, e.by, e.to, name, {sent: e.power - past, through: e.ally ? 0 : e.dealt, ally: e.ally ? e.dealt : 0, blocked: e.blocked, prevented: e.prevented, attack: true}, r); if(gifts.length) h.gifts = gifts;
        if(!e.ally){ raw[e.to] -= e.dealt; hits.push(h); }
        var room = e.blocked; seats[e.to].blocked += e.blocked;
        e.wall.forEach(function(w){
          var nm = w.label != null ? rxName(w.label) : null;
          if(!nm){ var dsd = prev.sides[e.to], c = (dsd.hand || []).concat(dsd.gear || []).filter(function(y){ return y && y.uid === w.uid; })[0]; nm = c ? c.name : "Something"; }
          var d = Math.min(room, w.n | 0), wr = row(e.to, nm, prev, next); room -= d; wr.blocked += d;
          if(w.label == null && faces[wr.name] && !held(prev.sides[e.to]).has(String(w.uid))) wr.blocks++;   /* gear: a hand card is counted as it leaves the hand */
        });
      }
      else if(e.k === "dmg"){
        /* damage a hero's own turn deals it: the maker's, when the token that says so was made by the opponent */
        var by = e.by, src = plain(e.src);
        if(by === e.to){ var b = ((before || prev).sides[e.to].board || []).filter(function(y){ return y && y.card && plain(y.card.name) === src && y.madeBy === 1 - e.to; })[0]; if(b) by = 1 - e.to; }
        raw[e.to] -= e.dealt;
        if(by === e.to){ seats[by].own += e.dealt; T.own = T.own || [0, 0]; T.own[by] += e.dealt; hits.push({own: by, through: e.dealt}); return; }
        h = credit(T, by, e.to, src, {sent: e.amount, through: e.dealt, prevented: e.prevented, arcane: e.type === "arcane"}, row(by, src, prev, next)); h.hp += e.dealt; hits.push(h);
        gifts = given(book.arcane(e), src, h.row, prev, next); if(gifts.length) h.gifts = gifts;
      }
      else if(e.k === "wait"){ e.amps = book.arcane(e); waits.push(e); }
      else if(e.k === "took"){
        var w0 = waits.findIndex(function(y){ return y.to === e.to && plain(y.src) === plain(e.src); }), wt = w0 >= 0 ? waits.splice(w0, 1)[0] : {amount: e.n, left: e.n};
        var soaked = Math.max(0, wt.left - (e.stopped | 0) - e.n), giver = e.by != null ? e.by : 1 - e.to;
        raw[e.to] -= e.n;
        h = credit(T, giver, e.to, plain(e.src), {sent: wt.amount, through: e.n, prevented: wt.amount - e.n, arcane: true}, row(giver, e.src, prev, next)); h.hp += e.n; hits.push(h);
        gifts = given(wt.amps || [], plain(e.src), h.row, prev, next); if(gifts.length) h.gifts = gifts;
        /* the pieces that were asked: each gives what it prints, in the order the sheet had them */
        var pr = prev.prompt || {}, on = (pr.sel || []).map(function(k){ return (pr.options || [])[k]; }).filter(Boolean);
        seats[e.to].prevented += soaked;
        on.forEach(function(o){ var d = Math.min(soaked, o.amount | 0); if(d > 0){ row(e.to, o.name, prev, next).prevented += d; soaked -= d; } });
      }
      else if(e.k === "ally"){ h = credit(T, e.by, e.to, plain(e.src), {sent: e.dealt, ally: e.dealt, arcane: true}, row(e.by, e.src, prev, next)); gifts = given(book.arcane(e), h.name, h.row, prev, next); if(gifts.length) h.gifts = gifts; }
      else if(e.k === "lose"){ raw[e.to] -= e.n; h = credit(T, e.by, e.to, plain(e.src), {sent: e.n, through: e.n}, row(e.by, e.src, prev, next)); h.hp += e.n; hits.push(h); }
      else if(e.k === "debt"){ raw[e.to] -= e.n; seats[e.to].own += e.n; T.own = T.own || [0, 0]; T.own[e.to] += e.n; hits.push({own: e.to, through: e.n}); }
      else if(e.k === "gain"){ raw[e.to] += e.n; seats[e.to].gained += e.n; row(e.to, e.src, prev, next).gained += e.n; T.gained = T.gained || [0, 0]; T.gained[e.to] += e.n; }
      else if(e.k === "stop") spare(e.to, e, prev, next);
      else if(e.k === "pool"){ (pools[e.to][e.pool] = pools[e.to][e.pool] || []).push({src: e.src, n: e.n | 0}); }
    });
    /* past zero: a hero dies at 0, so what the last blow had beyond it took no life. The rest must be the state's own figure. */
    [0, 1].forEach(function(s){
      var hp = next.sides[s].hp | 0;
      if(raw[s] < 0 && hp === 0){
        for(var k = hits.length - 1; k >= 0 && raw[s] < 0; k--){
          var y = hits[k], mine = y.own != null ? y.own === s : y.to === s, d = mine ? Math.min(y.through, -raw[s]) : 0; if(!d) continue;
          raw[s] += d; y.through -= d;
          if(y.own != null){ seats[s].own -= d; T.own[s] -= d; continue; }
          y.past += d; y.cell.through -= d; y.cell.past += d; y.row.through -= d; seats[y.by].through -= d; seats[y.by].past += d;
        }
      }
      hits.forEach(function(y){ if(y.to === s && y.hp < 0) y.hp = 0; });   /* a second blow of the same moment met a hero already at 0 (J391) */
      loose[s] += hp - raw[s];
      /* a pool never outlives what the seat still holds (a turn's end takes it back) */
      ["ward", "awd", "arcShield"].forEach(function(p){ var L = pools[s][p]; if(!L) return; var now = next.sides[s][p] | 0, sum = L.reduce(function(a, z){ return a + z.n; }, 0); while(L.length && sum > now){ sum -= L[0].n; L.shift(); } });
    });
    book.settle(next);
    used(prev, next, x, T);
    T.life = [next.sides[0].hp | 0, next.sides[1].hp | 0];
    if(T.life[0] !== (prev.sides[0].hp | 0) || T.life[1] !== (prev.sides[1].hp | 0)) line.push({i: i, life: T.life});
    if((next.turn | 0) !== (prev.turn | 0)) from = {};
    if((next.turn | 0) !== (prev.turn | 0)) seats[prev.turnPlayer | 0].floated += prev.sides[prev.turnPlayer | 0].res | 0;
    g = next;
  }

  /* the other seat's card that this phone knew, and that went face down again: into the arsenal, back under the deck. (`unseen` is the view's list of what it can not place) */
  function kept(p, q, s, u){
    return p.viewSeat != null && s !== p.viewSeat && !q.sides.some(function(sd){ return Object.keys(sd).some(function(k){ return k !== "unseen" && Array.isArray(sd[k]) && inZone(sd[k], u); }); }) && !(q.pending && q.pending.card && String(q.pending.card.uid) === u);
  }
  /* the cards that left a hand or an arsenal in this step, and the one played from anywhere else */
  function used(p, q, x, T){
    var pc = p.pending && p.pending.card, wasUid = x.a.uid != null ? String(x.a.uid) : null, payUid = pc ? String(pc.uid) : null;
    var line = A.playedBy(p, x.a, x.s, q);
    [0, 1].forEach(function(s){
      var hb = held(p.sides[s]), ha = held(q.sides[s]), S = seats[s];
      hb.forEach(function(c, u){
        if(ha.has(u) || p.viewSeat != null && env.DawnView.isPh(c)) return;
        know(c); var r = row(s, c.name, p, q);
        if(inZone(q.sides[s].pitch, u) || (p.pending && p.pending.seat === s && inZone(q.sides[s].deck, u) && x.a.t === "payConfirm")){ r.pitched++; r.pitch += c.pitch | 0; S.pitched++; S.pitch += c.pitch | 0; S.used++; }
        else if((p.sides[s].blockH || []).some(function(b){ return String(b) === u; })){ r.blocks++; S.blockedWith++; S.used++; }
        else if(x.s === s && (u === wasUid && x.a.t === "play" || u === payUid && p.pending.kind !== "activate")){ r.played++; S.played++; S.used++; }
        else if(inZone(q.sides[s].deck, u) || inZone(q.sides[s].intimidated, u) || kept(p, q, s, u)) return;
        else if((p.turnPlayer | 0) === s || x.s === s && !p.prompt){ r.spent++; S.spent++; S.used++; }
        else { r.lost++; S.lost++; }
      });
    });
    if(line && line.how === "play" && line.card && !held(p.sides[x.s]).has(String(line.card.uid))){ know(line.card); row(x.s, line.card.name, p, q).played++; seats[x.s].played++; seats[x.s].used++; }
  }

  turns.forEach(function(t){ t.hits.forEach(function(h){ delete h.cell; h.face = h.row.face; delete h.row; }); });
  return {turns: turns, seats: seats, over: g.over || null, turn: g.turn | 0, life: [g.sides[0].hp | 0, g.sides[1].hp | 0], loose: loose, unnamed: unnamed, line: line, waits: waits.length, end: g};
}

/* seat 1's count, for the one who sat there: every place that names a seat, turned round */
function mine(c){
  var r = function(a){ return a ? [a[1], a[0]] : a; }, o = c.over;
  return Object.assign({}, c, {seats: r(c.seats), loose: r(c.loose), unnamed: r(c.unnamed), life: r(c.life), over: o && (o.winner === 0 || o.winner === 1) ? Object.assign({}, o, {winner: 1 - o.winner}) : o,
    line: c.line.map(function(x){ return {i: x.i, life: r(x.life)}; }), end: Object.assign({}, c.end, {sides: r(c.end.sides), viewSeat: c.end.viewSeat == null ? c.end.viewSeat : 1 - c.end.viewSeat}),
    turns: c.turns.map(function(t){ return Object.assign({}, t, {who: 1 - t.who, seat: r(t.seat), life: r(t.life)}, t.own ? {own: r(t.own)} : null, t.gained ? {gained: r(t.gained)} : null,
      {hits: t.hits.map(function(h){ return Object.assign({}, h, {by: 1 - h.by, to: 1 - h.to}, h.gifts ? {gifts: h.gifts.map(function(x){ return Object.assign({}, x, {by: 1 - x.by}); })} : null); })}); })});
}

/* WHO GAVE EACH BONUS (A5). A bonus is said twice by the engine, as it is given and as it is spent (engine/effects.js, `EAR`); between the two it waits
   somewhere, and this is where its giver's name waits with it. Nothing here is a rule of the game: which bonus applies, and for how much, the engine has
   already said; this only answers "whose was it". What it cannot answer has no name (`loose`), and the page says so. */
function ledger(){
  var next = [[], []], amps = [[], []], amped = [[], []], named = [null, null], curses = [{}, {}], grants = new Map(), paid = new Map(), marks = {}, ctrs = {}, link = null;
  function put(o, k, x){ (o[k] = o[k] || []).push(x); }
  function total(L){ return L.reduce(function(a, x){ return a + x.n; }, 0); }
  /* the newest `n` of a list; what the list does not cover has no name */
  function newest(L, n){
    var out = [], left = n;
    for(var i = (L || []).length - 1; i >= 0 && left * L[i].n > 0; i--){ var d = Math.abs(L[i].n) < Math.abs(left) ? L[i].n : left; out.unshift({src: L[i].src, by: L[i].by, n: d}); left -= d; }
    if(left) out.push({n: left});
    return out;
  }
  /* one line of the engine's `gave`, as [{src, by, n} | {own, n} | {n}]; the last has no name */
  function who(x, by){
    var s = null, L;
    if(x.own || x.floor) return [x];
    if(x.src != null) return [{src: x.src, by: x.n < 0 ? 1 - by : by, n: x.n}];
    if(x.next){ L = next[by]; next[by] = []; return total(L) === x.n ? L : [{n: x.n}]; }
    if(x.mark != null) return newest(marks[x.mark], x.n);
    if(x.ctr != null) return newest(ctrs[x.ctr], x.n);
    if(x.pierce){ s = link && link.pierce.shift(); return [s && s.n === x.n ? s : {n: x.n}]; }   /* said in the order the damage step asks them */
    if(x.e) s = grants.get(x.e);
    else if(x.named){ s = named[by]; named[by] = null; }
    else if(x.curse){ L = curses[by][x.curse]; s = L && L.length ? {src: L[0], by: 1 - by} : null; }
    return [s ? {src: s.src, by: s.by, n: x.n} : {n: x.n}];
  }
  function lines(gave, by){ return (gave || []).reduce(function(a, x){ return a.concat(who(x, by)); }, []); }
  return {
    /* several permanents that leave together pay under one joined name ("Might, Vigor"): the op that was running says which of them it was */
    name: function(e, op){
      if(e.k === "paid") e.ops.forEach(function(o){ paid.set(o, e.src); });
      else if(op && typeof e.src === "string" && e.src.indexOf(", ") > 0 && paid.has(op)) e.src = paid.get(op);
      return e;
    },
    /* true when the event was only about a bonus */
    hear: function(e){
      switch(e.k){
        case "paid": return true;
        case "next": next[e.to].push({src: e.src, by: e.by, n: e.n}); return true;
        case "grant": grants.set(e.e, {src: e.src, by: e.by}); return true;
        case "named": named[e.to] = {src: e.src, by: e.to}; return true;
        case "mark": if(e.only) marks[e.uid] = []; put(marks, e.uid, {src: e.src, by: e.by, n: e.n}); return true;
        case "ctr": put(ctrs, e.uid, {src: e.src, by: e.by, n: e.n}); return true;
        case "curse": put(curses[e.to], e.kind, e.src); return true;
        case "amp": var s = e.e ? grants.get(e.e) : null; amps[e.to].push({src: s ? s.src : e.src, by: e.to, n: e.n}); return true;
        case "amped": amped[e.by] = [{src: plain(e.src), list: amps[e.by]}]; amps[e.by] = []; return true;
        case "swing": link = {by: e.by, uid: e.card.uid, base: e.base, parts: lines(e.gave, e.by), pierce: []}; return true;
        case "pump": if(link) link.parts.push({src: e.src, by: e.by, n: e.n}); return true;
        case "pierce": if(link) link.pierce.push({src: e.src, by: link.by, n: e.n}); return true;
      }
      return false;
    },
    /* an attack that landed or was destroyed -> {gifts: [{src, by, n}], loose} */
    attack: function(e){
      var mine = link && link.uid === e.card.uid && link.by === e.by ? link : null, all = (mine ? mine.parts : []).concat(lines(e.gave, e.by)), loose = e.power - (mine ? mine.base : e.card.power | 0) - total(all);
      /* power never goes below 0: what was taken beyond that took nothing */
      var over = total(all.filter(function(x){ return x.floor; }));
      for(var i = all.length - 1; i >= 0 && over > 0; i--) if(all[i].n < 0){ var d = Math.min(over, -all[i].n); all[i] = Object.assign({}, all[i], {n: all[i].n + d}); over -= d; }
      link = null;
      all.forEach(function(x){ if(x.src == null && !x.own && !x.floor) loose += Math.abs(x.n); });
      return {gifts: all.filter(function(x){ return x.src != null; }), loose: loose};
    },
    /* the amps that arcane damage was dealt with, once */
    arcane: function(e){ var a = amped[e.by][0]; if(!a || a.src !== plain(e.src)) return []; amped[e.by] = []; return a.list; },
    /* after a step: a bonus the state no longer holds is gone (a turn's end takes it back) */
    settle: function(g){
      g.sides.forEach(function(sd, s){
        if(!sd.buffNext) next[s] = []; if(!sd.amp) amps[s] = [];
        Object.keys(curses[s]).forEach(function(k){ var n = (sd.nextTurn || []).filter(function(x){ return x && x.kind === k && !x.spent; }).length; while(curses[s][k].length > n) curses[s][k].shift(); });
      });
      Object.keys(ctrs).forEach(function(u){ var n = 0; g.sides.forEach(function(sd){ n += ((sd.counters || {})[u] || {}).pow || 0; }); while(ctrs[u].length && total(ctrs[u]) > n) ctrs[u].shift(); });
    }
  };
}

/* what a seat still had to throw: the printed power and arcane damage of the cards in its deck, how many cards that is, and what its weapons swing for */
function left(g, seat, env){
  env = env || root; if(g.lean && seat !== g.viewSeat) return null;   /* the other player's deck is theirs */
  var P = env.DawnParser, sd = g.sides[seat], n = 0;
  (sd.deck || []).forEach(function(c){ n += reach(c, P); });
  var w = (sd.gear || []).filter(function(c){ return c && !c.destroyed && (c.power | 0) > 0; }).map(function(c){ return {name: plain(c.name), power: c.power | 0}; });
  return {damage: n, cards: (sd.deck || []).length, weapons: w};
}
function reach(c, P){
  var n = c.power | 0, fx = null;
  try { fx = P.fxParse(c); } catch(e){ return n; }
  (fx && fx.ops || []).forEach(function(o){ if(o && o[0] === "arcane" && typeof o[1] === "number") n += o[1]; });
  return n;
}
/* the value of the cards used: sent, stopped and healed, for each one. Null when none was used */
function worth(s){ return s.sent + s.blocked + s.prevented + s.gained; }
function per(x, n){ return n > 0 ? x / n : null; }
/* what the record keeps of the reader's own side: the life the other hero lost, what the defenders stopped, and the most that one card put past the
   defense at once. The blow that ends a game counts whole, as it is told at the table: 14 against a hero on 3 life is a hit for 14 */
function brief(c){
  var o = {d: c.seats[0].through | 0, b: c.seats[0].blocked | 0, h: 0, by: null};
  c.turns.forEach(function(t){ t.hits.forEach(function(h){ var n = (h.through | 0) + (h.past | 0); if(h.by === 0 && n > o.h){ o.h = n; o.by = h.name; } }); });
  return o;
}

return {count: count, brief: brief, mine: mine, left: left, worth: worth, per: per, plain: plain};
});
