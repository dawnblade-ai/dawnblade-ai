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
     an attack's power is the attack's, bonuses and all: `extra` says how much was not printed on it (§3's trap; A5 will know who gave it)
     a block is each defender's own number, and together never more than the attack had: gear first, then cards, then defense reactions
     an attack destroyed by its defender (phantasm) counts as sent and as stopped, by the strongest card that defended
     a prevention from a pool (Oasis Respite) goes to what filled the pool, the oldest first
     a token's damage on its victim's own turn (Bloodrot Pox) is its maker's
   A CARD USED left the hand or the arsenal because its owner used it: played, blocked with, pitched, or spent as a cost; or was played from another
   zone. A card the opponent's effect took is `lost`, one put back is neither.
     count(rec, env, start?) -> {turns, seats: [seat, seat], over, turn, life, loose, line: [{i, life}] each change of either life}   left(g, seat, env)   per(x, n)
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUITally = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){
"use strict";

/* "Mandible Claw — ability", "Kano — hero power": the card is what stands before the dash */
function plain(s){ return String(s || "").replace(/\s+[—-]\s+(?:ability|hero power)$/i, ""); }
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
    attacks: 0, turns: 0, used: 0, played: 0, pitched: 0, blockedWith: 0, spent: 0, lost: 0, pitch: 0, floated: 0, secs: 0, rows: {}};
}
function freshCell(){ return {sent: 0, through: 0, blocked: 0, prevented: 0, past: 0, ally: 0}; }

/* a card as the sheet draws it */
function faceOf(c){ return {name: plain(c.name), pitch: c.pitch | 0, img: c.img || c.dbImg || null}; }

function count(rec, env, start){
  env = env || root;
  var J = env.DawnJudge, EAR = env.DawnEffects.EAR, A = env.DawnAnnounce, AG = env.DawnUIAgain;
  var g = start || AG.dealt(rec, env), seats = [freshSeat(), freshSeat()], turns = [], loose = [0, 0], faces = {}, choices = [];
  var pools = [{}, {}], waits = [], floating = [0, 0], raw = [0, 0], i = 0, begin = 0, from = {}, line = [{i: 0, life: [g.sides[0].hp | 0, g.sides[1].hp | 0]}];

  /* the pictures: every card of both decks, then a token the first time it is named */
  g.sides.forEach(function(sd){ Object.keys(sd).forEach(function(k){ [].concat(sd[k] || []).forEach(function(x){ var c = x && x.card ? x.card : x; if(c && c.name && c.uid != null) know(c); }); }); });
  function know(c){ var n = plain(c.name); if(!faces[n] || !faces[n].img && (c.img || c.dbImg)) faces[n] = faceOf(c); return n; }
  function row(s, name, g0, g1){
    var n = plain(name) || "Something";
    if(!faces[n]) [g0, g1].forEach(function(q){ if(q) q.sides.forEach(function(sd){ (sd.board || []).concat(sd.gear || []).forEach(function(b){ var c = b && b.card ? b.card : b; if(c && plain(c.name) === n) know(c); }); }); });
    var R = seats[s].rows;
    return R[n] || (R[n] = {name: n, face: faces[n] || {name: n, pitch: 0, img: null}, sent: 0, through: 0, extra: 0, blocked: 0, prevented: 0, gained: 0,
      attacks: 0, hits: 0, played: 0, blocks: 0, pitched: 0, pitch: 0, spent: 0, lost: 0});
  }
  function turnOf(q){
    var t = q.turn | 0, last = turns[turns.length - 1];
    if(!last || last.turn !== t){ last = {turn: t, who: q.turnPlayer | 0, seat: [freshCell(), freshCell()], hits: [], life: null, at: null}; turns.push(last); seats[last.who].turns++; }
    return last;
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

  function reduce(q, x){ var evs = []; EAR.fn = function(e){ evs.push(e); }; try { return {out: J.reduce(q, x.a, x.s), evs: evs}; } finally { EAR.fn = null; } }

  for(i = 0; i < rec.actions.length; i++){
    var x = rec.actions[i], prev = g, T = turnOf(prev);
    if(!J.pendingOf(prev)) begin = i;   /* a play, its payment and its settling are one thing */
    /* a choice of the player's own: the move is theirs, no cost is being paid, and more than one is legal; "Play from here" sits down at one */
    if(!T.at && AG.isChoice(prev, x, env)) T.at = AG.choiceOf(i, prev, x, env);
    if(x.n) seats[x.s].secs += x.n;
    var ran = reduce(prev, x); EAR.fn = null;
    if(ran.out.error) throw new Error("the game could not be replayed (move " + (i + 1) + ")");
    var next = ran.out.state, hits = [], said = A.playedBy(prev, x.a, x.s, next);
    raw = [prev.sides[0].hp | 0, prev.sides[1].hp | 0]; if(said && said.card) from[x.s + plain(said.card.name)] = begin;
    ran.evs.forEach(function(e){
      var h = null;
      if(e.k === "atk" || e.k === "pop"){
        var name = know(e.card), r = row(e.by, name, prev, next), base = e.card.power | 0;
        r.attacks++; seats[e.by].attacks++; r.extra += Math.max(0, e.power - base);
        if(e.k === "pop"){
          h = credit(T, e.by, e.to, name, {sent: e.power, blocked: e.power, attack: true}, r);
          var best = null, sd = prev.sides[e.to];
          (sd.hand || []).forEach(function(c){ if(c && e.wall.indexOf(c.uid) >= 0 && (!best || (c.power | 0) > (best.power | 0))) best = c; });
          seats[e.to].blocked += e.power; row(e.to, best ? best.name : "Something", prev, next).blocked += e.power;
          return;
        }
        var past = e.gone ? Math.max(0, e.power - e.blocked) : 0;
        h = credit(T, e.by, e.to, name, {sent: e.power - past, through: e.ally ? 0 : e.dealt, ally: e.ally ? e.dealt : 0, blocked: e.blocked, prevented: e.prevented, attack: true}, r);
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
        if(by === e.to){ var b = (prev.sides[e.to].board || []).filter(function(y){ return y && y.card && plain(y.card.name) === src && y.madeBy === 1 - e.to; })[0]; if(b) by = 1 - e.to; }
        raw[e.to] -= e.dealt;
        if(by === e.to){ seats[by].own += e.dealt; T.own = T.own || [0, 0]; T.own[by] += e.dealt; hits.push({own: by, through: e.dealt}); return; }
        h = credit(T, by, e.to, src, {sent: e.amount, through: e.dealt, prevented: e.prevented, arcane: e.type === "arcane"}, row(by, src, prev, next)); h.hp += e.dealt; hits.push(h);
      }
      else if(e.k === "wait") waits.push(e);
      else if(e.k === "took"){
        var w0 = waits.findIndex(function(y){ return y.to === e.to && plain(y.src) === plain(e.src); }), wt = w0 >= 0 ? waits.splice(w0, 1)[0] : {amount: e.n, left: e.n};
        var soaked = Math.max(0, wt.left - e.n), giver = e.by != null ? e.by : 1 - e.to;
        raw[e.to] -= e.n;
        h = credit(T, giver, e.to, plain(e.src), {sent: wt.amount, through: e.n, prevented: wt.amount - e.n, arcane: true}, row(giver, e.src, prev, next)); h.hp += e.n; hits.push(h);
        /* the pieces that were asked: each gives what it prints, in the order the sheet had them */
        var pr = prev.prompt || {}, on = (pr.sel || []).map(function(k){ return (pr.options || [])[k]; }).filter(Boolean);
        seats[e.to].prevented += soaked;
        on.forEach(function(o){ var d = Math.min(soaked, o.amount | 0); if(d > 0){ row(e.to, o.name, prev, next).prevented += d; soaked -= d; } });
      }
      else if(e.k === "ally") credit(T, e.by, e.to, plain(e.src), {sent: e.dealt, ally: e.dealt, arcane: true}, row(e.by, e.src, prev, next));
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
      loose[s] += hp - raw[s];
      /* a pool never outlives what the seat still holds (a turn's end takes it back) */
      ["ward", "awd", "arcShield"].forEach(function(p){ var L = pools[s][p]; if(!L) return; var now = next.sides[s][p] | 0, sum = L.reduce(function(a, z){ return a + z.n; }, 0); while(L.length && sum > now){ sum -= L[0].n; L.shift(); } });
    });
    used(prev, next, x, T);
    T.life = [next.sides[0].hp | 0, next.sides[1].hp | 0];
    if(T.life[0] !== (prev.sides[0].hp | 0) || T.life[1] !== (prev.sides[1].hp | 0)) line.push({i: i, life: T.life});
    if((next.turn | 0) !== (prev.turn | 0)) from = {};
    if((next.turn | 0) !== (prev.turn | 0)) seats[prev.turnPlayer | 0].floated += prev.sides[prev.turnPlayer | 0].res | 0;
    g = next;
  }

  /* the cards that left a hand or an arsenal in this step, and the one played from anywhere else */
  function used(p, q, x, T){
    var pc = p.pending && p.pending.card, wasUid = x.a.uid != null ? String(x.a.uid) : null, payUid = pc ? String(pc.uid) : null;
    var line = A.playedBy(p, x.a, x.s, q);
    [0, 1].forEach(function(s){
      var hb = held(p.sides[s]), ha = held(q.sides[s]), S = seats[s];
      hb.forEach(function(c, u){
        if(ha.has(u)) return;
        know(c); var r = row(s, c.name, p, q);
        if(inZone(q.sides[s].pitch, u) || (p.pending && p.pending.seat === s && inZone(q.sides[s].deck, u) && x.a.t === "payConfirm")){ r.pitched++; r.pitch += c.pitch | 0; S.pitched++; S.pitch += c.pitch | 0; S.used++; }
        else if((p.sides[s].blockH || []).some(function(b){ return String(b) === u; })){ r.blocks++; S.blockedWith++; S.used++; }
        else if(x.s === s && (u === wasUid && x.a.t === "play" || u === payUid && p.pending.kind !== "activate")){ r.played++; S.played++; S.used++; }
        else if(inZone(q.sides[s].deck, u) || inZone(q.sides[s].intimidated, u)) return;
        else if((p.turnPlayer | 0) === s || x.s === s && !p.prompt){ r.spent++; S.spent++; S.used++; }
        else { r.lost++; S.lost++; }
      });
    });
    if(line && line.how === "play" && line.card && !held(p.sides[x.s]).has(String(line.card.uid))){ know(line.card); row(x.s, line.card.name, p, q).played++; seats[x.s].played++; seats[x.s].used++; }
  }

  turns.forEach(function(t){ t.hits.forEach(function(h){ delete h.cell; h.face = h.row.face; delete h.row; }); });
  return {turns: turns, seats: seats, over: g.over || null, turn: g.turn | 0, life: [g.sides[0].hp | 0, g.sides[1].hp | 0], loose: loose, line: line, waits: waits.length, end: g};
}

/* what a seat still had to throw: the printed power and arcane damage of the cards in its deck, how many cards that is, and what its weapons swing for */
function left(g, seat, env){
  env = env || root;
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

return {count: count, left: left, worth: worth, per: per, plain: plain};
});
