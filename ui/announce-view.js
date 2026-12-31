/* ============================================================
   CRESCENDO — ui/announce-view.js  ·  DawnUIAnnounce: the announcement slab and the glimpse
   SCREENS-TABLE.md T5 (the opponent's play) and T8 (the hit) · MOTION.md §3, §4 · engine/announce.js

   Every play is said, bold, on THE PILE (ui/notices.js, v8.99): its words go up as its beat begins and stay on their own clock,
   so what just happened is still readable while the next thing happens. Cards still move ONE AT A TIME: every card played or
   pitched is glimpsed large, once, then lands where it lives. `engine/announce.js` says WHAT (and never names what the viewer may not see); this file turns those lines
   into director beats and adds NO fact of its own.

     beatsFor(step, viewer, view)   PURE. {seat, action, prev, next} (local.js's onStep) -> an ordered list of
                                    DESCRIPTORS, the table's story of that one action (see the shapes below).
     createAnnouncer({director, viewer, layer, layout, ...})  -> {hear(step), play(descriptors), dispose()}
                                    descriptors -> DOM clones + director beats (this file never calls `animate`).
     Announcer(props)               the Preact component: renders the slab/scrim layer and wires a controller;
                                    `props.api.current` (or `props.onReady(ctl)`) is the controller.

   DESCRIPTOR SHAPES (all `seat`s are seat indices; names/cards are only ever what announce.js said):
     {kind:"play", own, line, slab, card, extras, attack, reaction, dest}        a card goes to the chain
     {kind:"pitch", own, seat, cards}                                            cards go to the pitch zone
     {kind:"block", own, seat, cards}                                            blockers move up
     {kind:"arsenal", own, seat, card}                                           a card set (card null = face down)
     {kind:"note", seat, slab}                                                   a slab with no card (NO BLOCK)
     {kind:"tell", seat, slab, attacker, wall, power, stopped}                   a hit turned away: NO DAMAGE (`wall`: the cards that defended)
     {kind:"effect", seat, own, card, slab, look, src}                                what a card's text did (slab.fx: it wraps; look: the card it looked at)
     {kind:"hit", side, dmg, from, to, attacker, wall, link, source}             damage dealt (side = the victim); no `attacker` = an effect's
     {kind:"ko", side, winner, dmg, from, to}                                    the lethal hit / the game ends
     {kind:"lifegain", side, n, from, to}   {kind:"prevent", side}   {kind:"goagain", seat}
     {kind:"turn", seat}   {kind:"draw", seat, own, n, cards}   {kind:"again", seat, n}  (a power restated: no motion)
     {kind:"change", seat, items, slab?}                                         what the step did to the board (V4, ui/change.js): one beat for all of it
   `slab` = {label, line, seat}; `from`/`to` are life as a fraction of the hero's starting life (the bar's scaleX).
   ============================================================ */
(function(root, factory){
  var A = (typeof module === "object" && module.exports) ? require("../engine/announce.js") : root.DawnAnnounce;
  var V = (typeof module === "object" && module.exports) ? require("../engine/view.js") : root.DawnView;
  var N = (typeof module === "object" && module.exports) ? require("./notices.js") : root.DawnUINotices;
  var S = (typeof module === "object" && module.exports) ? require("./strike.js") : root.DawnUIStrike;
  var CH = (typeof module === "object" && module.exports) ? require("./change.js") : root.DawnUIChange;
  if(typeof module === "object" && module.exports) module.exports = factory(root, A, V, N, S, CH);
  else root.DawnUIAnnounce = factory(root, A, V, N, S, CH);
})(typeof self !== "undefined" ? self : this, function(root, A, V, N, S, CH){

var upper = function(s){ return String(s == null ? "" : s).toUpperCase(); };
var REACTION_SUBS = {"attack reaction": 1, "defense reaction": 1, "instant": 1};
var CARD_W = 236, CARD_H = 330;     /* the flying clone is sized once, at glimpse size (MOTION 1.2) */

/* THE RESULT, said to the viewer (review 2026-11-28 #4): personal and asymmetric. `over` = the engine's {winner, how}; `names` = the seats' names.
   -> {kind: "win" | "fell" | "draw", line, sub}. The word DAWNBREAK stays; the line under it says what happened to YOU, and the sub says how.
   A draw (winner null: the simultaneous KO of CR 4.5.4a, or a dead position) is never told as somebody's win. Adds no fact: both fields are the engine's. */
function resultOf(over, viewer, names){
  var o = over || {}, nm = function(i){ return (names && names[i]) || "They"; }, foe = nm(1 - viewer), how = o.how;
  /* the clock (engine/judge.js): a seat ran out of time, or LAST LIGHT ended it (`over.light`): higher life wins, level is a draw */
  if(how === "clock") return o.winner == null ? {kind: "draw", line: "DRAW", sub: "Level on life at Last Light"}
    : o.winner === viewer ? {kind: "win", line: "YOU WIN", sub: o.light ? "Higher life at Last Light" : foe + " ran out of time"}
    : {kind: "fell", line: "YOU FALL", sub: o.light ? nm(o.winner) + " had more life at Last Light" : "You ran out of time"};
  if(how === "disputed") return {kind: "draw", line: "NO RESULT", sub: "The judge could not settle this one"};
  if(o.winner == null) return {kind: "draw", line: "DRAW", sub: how === "stalemate" ? "A dead position: neither hero can finish" : "Both heroes fall together"};
  if(o.winner === viewer){
    return {kind: "win", line: "YOU WIN", sub: how === "concession" ? foe + " conceded" : how === "forfeit" ? foe + " left the table" : foe + " is out of life"};
  }
  return {kind: "fell", line: "YOU FALL", sub: how === "concession" ? "You conceded" : how === "forfeit" ? "Your phone was quiet for too long" : nm(o.winner) + " wins on life"};
}

/* what a card that is no attack, reaction or instant is, in one word */
function kindOf(c){ var t = String((c && c.tt) || ""), m = /\b(aura|item|ally|equipment)\b/i.exec(t.split(/[-–—]/).slice(1).join(" ")); return m ? upper(m[1]) : c ? "ACTION" : "A CARD"; }

/* the name a slab speaks for a seat: the viewer's own seat is "YOU", or `view.me` where somebody watches a game that is not theirs */
function seatName(seat, viewer, view){
  if(seat === viewer) return view && view.me ? upper(view.me) : "YOU";
  var n = view && view.names && view.names[seat];
  return upper(n || "THEY");
}
const clamp01 = function(x){ return x < 0 ? 0 : x > 1 ? 1 : x; };

/* is this card on the combat chain or the stack once the step is done (P16a)? An effect beat's card flies to the chain only then;
   one whose card stays where it lives (a piece of gear, an aura, the hero, a looked-at card) fades where it was glimpsed */
function onChain(st, card){
  if(!st || !card || card.uid == null) return false;
  return [].concat(st.chainCards || [], st.stack || []).some(function(e){ var c = (e && e.card) || e; return !!c && c.uid === card.uid; });
}

/* ============================================================
   beatsFor — PURE
   ============================================================ */
function beatsFor(step, viewer, view){
  view = view || {};
  var lines = A.say(step, viewer), prev = step.prev, next = step.next, out = [];
  var nm = function(seat){ return seatName(seat, viewer, view); };
  var hero = function(i){ var n = String((next.sides[i] || {}).name || ""); return {full: n, short: n.split(/[ ,]/)[0]}; };
  /* A HERO THAT BECAME ANOTHER CARD in this step (Arakni and the Agents of Chaos): a beat of its own, once, in place of the line that says so */
  var nowIs = function(s, i){ var b = ((s && s.builds) || [])[i]; return b && b.heroRec ? b.heroRec.n : null; };
  var forms = [0, 1].map(function(i){ var a = nowIs(prev, i), b = nowIs(next, i); return a && b && a !== b ? {was: a, now: b} : null; });
  var form = function(i, l){
    var f = forms[i]; if(!f) return; forms[i] = null;
    out.push({kind: "form", seat: i, own: i === viewer, line: l, was: f.was, now: f.now, slab: {label: nm(i) + " · NEW FORM", line: upper((i === viewer ? "become " : "becomes ") + f.now), seat: i}});
  };
  var maxHp = function(i){ var s = next.sides[i] || {}; return (view.maxLife && view.maxLife[i]) || s.maxHp || s.hp || 20; };
  var lifeLines = lines.filter(function(l){ return l.k === "life"; });
  var used = new Set();
  /* THE BLOW (V3, ui/strike.js): the attack that landed or was stopped, the cards that defended (they have left the table by `next`, so they are
     read off `prev`; a card this viewer may not see is left out), the power it struck with and what the wall took. `past`: what got through the wall */
  var blow = function(def, past){
    var a = prev.pend && prev.pend.card, now = next.pend || {}, sd = prev.sides[def] || {}, hid = V.hiddenUids(prev, viewer), has = function(ids, c){ return !!c && (ids || []).indexOf(c.uid) >= 0 && !hid.has(String(c.uid)); };
    var pw = now.power != null ? now.power | 0 : 0, w = now.wall | 0, no = 1 + (prev.chain || []).filter(function(x){ return x && x.kind !== "arc"; }).length;   /* which link of its chain this is (an arcane chip is none) */
    return {attacker: a || null, wall: (sd.hand || []).filter(function(c){ return has(sd.blockH, c); }).concat((sd.gear || []).filter(function(c){ return has(sd.blockG, c); })), power: past ? Math.max(0, pw - w) : pw, stopped: w, link: a ? no : 0};
  };
  var over = next.over && !(prev.over) ? next.over : null;
  var loser = over && over.winner != null ? 1 - over.winner : null;   /* a draw (winner null) has no loser: both fell, or nothing could finish; its ko beat (side 1 by convention, so both seats are told the same story) pulls no portrait down */

  lines.forEach(function(l){
    var own = l.seat === viewer;
    if(l.k === "attack" || l.k === "play" || l.k === "ability" || l.k === "hero"){
      if(l.again){ out.push({kind: "again", seat: l.seat, n: l.n, line: l}); return; }
      var reaction = !!REACTION_SUBS[l.sub];
      var swings = /^swinging/.test(l.sub || "") || l.sub === "swing";
      /* your own plays are said too (v8.99), to you: "YOU · ATTACK FOR 4", "PLAY SNATCH" */
      var s_ = own ? "" : "S", verb = (l.k === "hero" ? "USE" : l.k === "ability" ? "ACTIVATE" : "PLAY") + s_;
      var small = l.k === "attack" && l.n != null ? (swings ? "SWING" : "ATTACK") + s_ + " FOR " + l.n + (l.ga ? " · GO AGAIN" : "")
        : l.sub && l.sub !== "activates" ? upper(l.sub) : l.k === "ability" ? "ABILITY" : l.k === "hero" ? "HERO ABILITY" : kindOf(l.card);
      var extras = (l.pitched || []).map(function(c){ return {card: c, name: c.name, pitch: c.pitch | 0}; });
      if(own && extras.length) out.push({kind: "pitch", own: true, seat: l.seat, cards: extras.map(function(e){ return e.card; }), line: l});
      out.push({kind: "play", own: own, seat: l.seat, line: l, card: l.card, extras: own ? [] : extras, attack: l.k === "attack",
                reaction: reaction, dest: "chain", lone: l.k !== "attack" && !next.pend, back: !l.card,
                /* a permanent is not played again to attack: "SWINGS FOR 3 · WITH TITAN'S FIST" (l.used, v8.99) */
                slab: {label: nm(l.seat) + " · " + small, line: (l.used && l.k === "attack" ? "WITH" : verb) + " " + upper(String(l.head).replace(/ — (?:hero power|ability)$/i, "")), seat: l.seat}});
      if(l.k === "attack" && l.ga) out.push({kind: "goagain", seat: l.seat, line: l});
    }
    else if(l.k === "block"){
      var cards = l.cards || (l.card ? [l.card] : []);
      if(!own) out.push({kind: "note", seat: l.seat, line: l, cards: cards, extras: cards.slice(1).map(function(c){ return {card: c, name: c.name, pitch: 0}; }), card: cards[0] || null,
                         slab: {label: nm(l.seat) + " · BLOCKING" + (cards.length > 1 ? " · WITH " + cards.length : ""), line: cards.map(function(c){ return upper(c.name); }).join(" + "), seat: l.seat}});
      out.push({kind: "block", own: own, seat: l.seat, cards: cards, line: l, card: cards[0] || null,
                slab: own ? {label: "YOU · BLOCK" + (cards.length > 1 ? " · WITH " + cards.length : ""), line: cards.map(function(c){ return upper(c.name); }).join(" + "), seat: l.seat} : undefined});
    }
    else if(l.k === "noblock"){
      out.push({kind: "note", seat: l.seat, line: l, card: null, slab: {label: nm(l.seat), line: "NO BLOCK", seat: l.seat}});
    }
    else if(l.k === "arsenal"){
      if(!own) out.push({kind: "note", seat: l.seat, line: l, card: null, back: true, slab: {label: nm(l.seat) + " · ARSENAL", line: "A CARD, FACE DOWN", seat: l.seat}});
      out.push({kind: "arsenal", own: own, seat: l.seat, card: l.card, line: l});
    }
    else if(l.k === "pitch"){
      var cs = (l.pitched || []);
      if(!own) out.push({kind: "note", seat: l.seat, line: l, card: null, extras: cs.map(function(c){ return {card: c, name: c.name, pitch: c.pitch | 0}; }),
                         slab: {label: nm(l.seat) + " · PITCH", line: cs.map(function(c){ return upper(c.name); }).join(" + "), seat: l.seat}});
      out.push({kind: "pitch", own: own, seat: l.seat, cards: cs, line: l});
    }
    else if(l.k === "hit"){
      var victim = 1 - l.seat, mk = lifeLines.filter(function(x){ return x.seat === victim && x.n < 0 && !used.has(x); })[0];
      if(mk){ used.add(mk); var hp = mk.total; out.push(Object.assign(lethalOr(victim, -mk.n, (hp - mk.n) / maxHp(victim), hp / maxHp(victim), hp <= 0, l.sub), blow(victim))); }
    }
    else if(l.k === "blocked"){
      if(l.head === "PREVENTED") out.push(Object.assign({kind: "prevent", side: l.seat, line: l}, blow(l.seat, true)));
      else out.push(Object.assign({kind: "tell", seat: l.seat, line: l, src: prev.pend && prev.pend.card}, blow(l.seat), {slab: {label: nm(l.seat) + " · NO DAMAGE", line: upper(l.sub) + " BLOCKED", seat: l.seat}}));
    }
    else if(l.k === "effect" && forms[l.seat] && /\bthe web shifts\b|\bback to the brood\b|\bturns over, now\b/i.test(l.sub || "")) form(l.seat, l);
    else if(l.k === "effect"){
      /* WHAT A CARD'S TEXT DID (v7.34, ALPHA M2): the card glimpsed (where the viewer may see it) and its clauses on a
         slab that wraps — announce.js's words, said for BOTH seats, because the point is to check the right thing happened */
      var body = String(l.sub || "").replace(new RegExp("^" + String(l.head).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " — "), "");
      /* the engine's cost glyphs, said as words on the slab ("3 or less base {p}" -> "3 or less base power"): `say` already does it (J112) */
      if(A.symWords) body = A.symWords(body);
      /* J46 (tester 2026-12-11): an effect that LOOKS at or reveals a card (the judge's `revealed`, set by this step) glimpses THAT card,
         where this viewer may see it (`_to`: a private look is the looker's alone), and holds it longer (`look`); the slab still names the source */
      var rv = next && next.revealed, pv = prev && prev.revealed;
      var look = !!(rv && rv.name && !rv.hidden && (rv._to == null || rv._to === viewer) && !(pv && pv.uid === rv.uid) && body.indexOf(rv.name) >= 0);
      /* `src`: the card the slab names (the line's own card, resolving and public), kept when `card` is the glimpsed one,
         so a reader can check what the label names (P13d: a hidden twin of the source in the deck is not what it names) */
      out.push({kind: "effect", seat: l.seat, own: own, line: l, card: look ? rv : (l.card || null), look: look || undefined,
                src: look && l.card ? l.card : undefined, stays: !onChain(next, look ? rv : l.card),
                /* said to the reader ("your deck"), a hero's own line by its ability; "is marked" is the hero's state, no ability of its own */
                slab: {label: nm(l.seat) + (/^is marked\b/.test(body) ? "" : " · " + N.headFor(l.head, hero(l.seat))), line: N.toReader(body, hero(viewer), hero(1 - viewer)), seat: l.seat, fx: true}});
    }
    else if(l.k === "turn"){
      out.push({kind: "turn", seat: l.seat, line: l, slab: {label: "", line: l.seat === viewer ? "YOUR TURN" : nm(l.seat) + "'S TURN", seat: l.seat}});
    }
  });
  [0, 1].forEach(function(i){ form(i, null); });
  /* life changes not claimed by a hit line: a loss with no attacker (an effect), or a gain */
  lifeLines.forEach(function(m){
    if(used.has(m)) return;
    var hp = m.total, d = m.n, side = m.seat;
    if(d < 0) out.push(lethalOr(side, -d, (hp - d) / maxHp(side), hp / maxHp(side), hp <= 0, m.sub));
    else if(d > 0) out.push({kind: "lifegain", side: side, n: d, from: clamp01((hp - d) / maxHp(side)), to: clamp01(hp / maxHp(side)), line: m});
  });
  function lethalOr(side, dmg, from, to, dead, source){
    if(dead || (over && loser === side)) return {kind: "ko", side: side, winner: over ? over.winner : 1 - side, dmg: dmg, from: clamp01(from), to: 0, how: over ? over.how : "life", source: source || ""};
    return {kind: "hit", side: side, dmg: dmg, from: clamp01(from), to: clamp01(to), source: source || ""};
  }
  if(over && !out.some(function(b){ return b.kind === "ko"; })) out.push({kind: "ko", side: loser == null ? 1 : loser, winner: over.winner, dmg: 0, from: 0, to: 0, how: over.how, source: over.how || ""});

  /* cards dealt: the deck shrank and the hand grew by the same count (a draw; a retrieve does not shrink the deck).
     The viewer's own cards may be named — only if the viewer may know them; theirs are backs and a number. */
  [0, 1].forEach(function(i){
    var ps = prev.sides[i] || {}, ns = next.sides[i] || {};
    var dh = (ns.hand || []).length - (ps.hand || []).length, dd = (ps.deck || []).length - (ns.deck || []).length;
    if(dh > 0 && dd === dh){
      var hid = V.hiddenUids(next, viewer), names = [];
      if(i === viewer){
        var had = new Set((ps.hand || []).map(function(c){ return String(c && c.uid); }));
        (ns.hand || []).forEach(function(c){ if(c && !had.has(String(c.uid)) && !hid.has(String(c.uid))) names.push(c); });
      }
      out.push({kind: "draw", seat: i, own: i === viewer, n: dh, cards: names});
    }
  });
  /* V4: NOTHING CHANGES SILENTLY (ui/change.js): what this step did to the board, in one beat after what caused it. Not under a final blow */
  if(CH && !out.some(function(b){ return b.kind === "ko"; })){
    var said = out.map(function(b){ return (b.slab ? b.slab.label + " " + b.slab.line : "") + " " + (b.source || ""); }).join(" ");
    var ch = CH.tellOf(step, viewer, {said: said, nm: nm, me: hero(viewer), foe: hero(1 - viewer)}); if(ch) out.push(ch);
  }
  /* the turn passes, then the cards are dealt for it: draw before turn would show a hand that is not yet yours */
  out.sort(function(a, b){ return rank(a) - rank(b); });
  return out;
}
/* a stable story order: what was played, what it did, then the board settling (draw, turn) */
function rank(b){ return {draw: 7, turn: 8, ko: 6, change: 5}[b.kind] || 0; }

/* ============================================================
   the controller: descriptors -> DOM clones + director beats
   ============================================================ */
var poseOf = function(r, k){ return {x: r.x, y: r.y, s: (r.w / CARD_W) * (k || 1)}; };
var LONE_TOP = 14;   /* ui/table.css .atk.lone .cd.hz: a sideways card stands under the step's word, clear of the priority band */
/* a card printed sideways lies on its side wherever it is not in a hand (J527): the same clone, turned a quarter on its way there, across the middle of the box
   `r`, or `w` wide from the top of it and inside the `W` of the screen (the big look, the centre). Every other card: its pose as ever */
var laid = function(card, r, w, W){
  if(!card || !card.hz) return poseOf(r);
  var h = (w || r.w) * CARD_W / CARD_H, x = r.x + (r.w - (w || r.w)) / 2;
  return {x: w ? Math.max(12, Math.min(W - 12 - w, x)) : x, y: w ? r.y + h : r.y + (r.h + h) / 2, s: h / CARD_W, r: -90};
};

/* a default table, in the layer's own pixel space, for a lab or a table that has not measured yet.
   The real table passes `layout.rect(place, arg)` from its cached slot rectangles (MOTION 1.4). */
function defaultLayout(size){
  var W = size.w, H = size.h, gw = W * .59, gh = gw * CARD_H / CARD_W;
  var rect = {
    glimpse: function(){ return {x: (W - gw) / 2, y: Math.max(8, (H - gh) / 2 - 10), w: gw, h: gh}; },
    hand: function(card, i){ return {x: 10 + (i || 0) * 70, y: H - 120, w: 64, h: 90}; },
    oppHand: function(){ return {x: W / 2 - 32, y: -100, w: 64, h: 90}; },
    deck: function(seat){ return {x: W - 74, y: seat === 0 ? H - 120 : 20, w: 64, h: 90}; },
    chain: function(){ return {x: W / 2 - 32, y: H * .42, w: 64, h: 90}; },
    pile: function(seat){ return {x: W - 80, y: seat === 0 ? H * .66 : H * .08, w: 64, h: 90}; },
    grave: function(seat){ return {x: 16, y: seat === 0 ? H * .66 : H * .08, w: 64, h: 90}; },
    arsenal: function(seat){ return {x: W - 150, y: seat === 0 ? H * .66 : H * .08, w: 64, h: 90}; },
    bout: function(seat){ return {x: seat === 0 ? 0 : W / 2, y: 0, w: W / 2, h: 48}; },
    life: function(seat){ return {x: seat === 0 ? W / 2 - 70 : W / 2 + 36, y: 8, w: 34, h: 34}; },
    wall: function(seat, i){ return {x: W / 2 - 70 + (i || 0) * 76, y: seat === 0 ? H * .55 : H * .22, w: 64, h: 90}; },
    small: function(i){ return {x: W * .69, y: Math.max(8, (H - gh) / 2 - 10) + i * 16, w: 92, h: 128}; }
  };
  return {rect: function(place, a, b){ var f = rect[place]; return f ? f(a, b) : rect.glimpse(); }, el: function(){ return null; }};
}

function createAnnouncer(o){
  var director = o.director, viewer = o.viewer, layer = o.layer, view = o.view || {};
  var doc = o.document || (typeof document !== "undefined" ? document : null);
  var size = o.size || (layer && layer.clientWidth ? {w: layer.clientWidth, h: layer.clientHeight} : {w: 393, h: 402});
  var layout = o.layout || defaultLayout(size);
  var cards = [];                      /* clones this controller made and has not removed */
  var disposed = false;
  var tune = o.tune || null;
  var pile = N && q("pile") ? N.create({el: q("pile"), document: doc, viewer: viewer, setTimer: o.setTimer, clearTimer: o.clearTimer, now: o.now,
    ms: function(){ return tune ? tune.get("notice") : 4000; }, max: function(){ return tune ? tune.get("pile") : 4; }, avail: function(){ var r = layout && layout.room && layout.room(); return r && r.centre ? r.centre - r.top : 1e4; }}) : null;

  function q(name){ return layer && layer.querySelector ? layer.querySelector(".an-" + name) : null; }
  function elOf(name, seat){ var e = layout.el && layout.el(name, seat); return e || null; }
  function clone(card, o2){
    if(!doc) return null;
    var c = doc.createElement("div");
    c.className = "an-card" + (card ? "" : " an-hidden");
    var KC = root && root.DawnUICard;
    if(card && KC && KC.isAbility && KC.isAbility(card)){ var ab = KC.abilityDom(doc, card); ab.className += " an-ab"; c.appendChild(ab); }
    else if(card && card.img){ var im = doc.createElement("img"); im.alt = card.name || ""; im.src = card.img; im.decoding = "async"; c.appendChild(im); c._img = im; }
    else if(card){ var sp = doc.createElement("span"); sp.className = "an-nm"; sp.textContent = card.name || ""; c.appendChild(sp); }
    var back = doc.createElement("div"); back.className = "an-cardback"; back.style.opacity = (o2 && o2.faceDown) || !card ? "1" : "0"; c.appendChild(back);
    if(o2 && o2.pitch){ var ch = doc.createElement("span"); ch.className = "an-chip p" + o2.pitch; ch.textContent = "PITCH +" + o2.pitch; c.appendChild(ch); }
    c.style.opacity = "0";
    if(layer) layer.appendChild(c);
    cards.push(c);
    return {el: c, back: back};
  }
  /* THE HOLD STARTS ONCE THE ART HAS DECODED (v7.34, ALPHA M2 — "cards sometimes haven't loaded"): a beat that shows card art
     carries `ready`, the decode of every clone it shows; the director waits on it, capped (`READY_CAP`), so a slow image
     never stalls the table. */
  function readyOf(list){
    var ps = [];
    (list || []).forEach(function(c){ var im = c && c.el && c.el._img; if(im && im.decode) ps.push(im.decode().catch(function(){})); });
    if(!ps.length) return null;
    var all = Promise.all(ps);
    /* a clone has no place until its flight gives it one: while the director waits it is out of sight, or it stands whole in the top left corner (v9.08) */
    all.veil = function(on){ list.forEach(function(c){ if(c && c.el) c.el.style.visibility = on ? "hidden" : ""; }); };
    return all;
  }
  function drop(c){ if(c && c.el && c.el.parentNode) c.el.parentNode.removeChild(c.el); var i = cards.indexOf(c && c.el); if(i >= 0) cards.splice(i, 1); }
  /* the big look: a sideways card takes the width of the screen, or the look's own where the cards that paid stand beside it */
  var across = function(){ return layer && layer.clientWidth || size.w; };
  function lookOf(card, xs){ var r = layout.rect("glimpse"), W = across(); return laid(card, r, xs && xs.length ? 0 : Math.min(W - 24, r.h * 1.16), W); }
  /* where a card comes to stand at the centre. With no attack there it stands in the middle (.atk.lone), a sideways one as wide as an attack is tall */
  function slotOf(d){
    var r = layout.rect(d.dest || "chain", d.seat), W = across(), up = d.card && d.card.hz ? LONE_TOP : 0;
    if(d.lone && r.x > -1000) r = {x: (W - r.w) / 2, y: r.y + up, w: r.w, h: r.h};
    return r.x > -1000 ? laid(d.card, r, r.h, W) : poseOf(r);
  }
  function hide(card, on){ if(o.onHide && card && card.uid != null) o.onHide(card.uid, on); }
  function land(d){ if(o.onLand) o.onLand(d); }
  /* THE WORDS GO UP AS THE BEAT BEGINS (a hit's as it lands, a change of the board's when its picture is over), and the big card finds its place under what is still up there: asked at that
     moment, because how many notices are left is only known then. A notice is let go when its beat is over. */
  function tell(d, b){
    var n = pile ? N.noticeOf(d, function(seat){ return seatName(seat, viewer, view); }) : null;
    if(!n){ if(d.kind === "turn" && o.onTold){ var first = b.begin; b.begin = function(x){ o.onTold(d, null); if(first) first.call(b, x); }; } return; }   /* a turn has a banner and no notice; the last act must hear it (J292) */
    var hook = d.kind === "hit" || d.kind === "lifegain" ? "contact" : "begin", was = b[hook], over = b.commit, h = null, big = !!(b.pose && b.pose.glimpse) && !(d.own && d.reaction);
    b[hook] = function(x){
      if(o.onTold) o.onTold(d, n, function(seat){ return seatName(seat, viewer, view); });   /* the last act (ui/lastact.js) hears each notice as it goes up */
      h = pile.push(n, big);
      if(big && layout.room && d.kind !== "form"){   /* a change of form takes the whole table: the pile waits in the dark behind it */
        var rm = Object.assign(layout.room(), {n: pile.count(), short: pile.short(), max: tune ? tune.get("pile") : 4}), fit = N.roomFor(rm), ex = layout.extras;
        pile.over(fit.rows);
        if(!fit.rows && pile.tall() > rm.head) fit = N.roomFor(Object.assign(rm, {n: 1, head: pile.tall(), solo: true}));
        layout.under = fit.rows || rm.solo ? fit : null; layout.extras = (b.extras || []).length;
        var g = lookOf(d.card, b.extras);
        if(b.pose.back === b.pose.glimpse) b.pose.back = g;
        b.pose.glimpse = g; (b.extras || []).forEach(function(e, i){ e.glimpse = laid((d.extras[i] || {}).card, layout.rect("small", i)); });
        layout.under = null; layout.extras = ex;
      }
      if(was) was.call(b, x);
    };
    if(d.kind === "change"){ b[hook] = was; b.commit = function(x){ if(over) over.call(b, x); if(o.onTold) o.onTold(d, n); pile.push(n, false).release(); }; return; }   /* the picture first, then why: the words stand where the other hero's row is */
    b.commit = function(x){ if(big) pile.over(null); if(h) h.release(); if(over) over.call(b, x); };
  }
  function live(on){ var sc = q("scrim"); if(sc) sc.classList.toggle("live", !!on); }

  /* descriptor -> [director beat] */
  function toBeats(d){
    var R = layout.rect, seat = d.seat;
    switch(d.kind){
      case "play": {
        var gl = lookOf(d.card, d.own ? null : d.extras), dest = slotOf(d);
        if(d.own){
          var fromR = d.card ? R("hand", d.card) : R("deck", seat), c = clone(d.card);
          var b = {kind: d.reaction ? "reaction" : "play", attack: !!d.attack, reaction: !!d.reaction, els: {card: c && c.el, back: c && c.back},
            pose: {from: poseOf(fromR), glimpse: d.reaction ? dest : gl, slot: dest}, reveal: false,
            begin: function(){ hide(d.card, true); if(c) c.el.style.opacity = "1"; },
            commit: function(){ drop(c); hide(d.card, false); land(d); }};
          var rb = readyOf([c]); if(rb) b.ready = rb;
          return [b];
        }
        var cc = clone(d.card, {faceDown: !d.card}), xs = (d.extras || []).map(function(x, i){ return {c: clone(x.card, {pitch: x.pitch}), x: x, card: x.card, i: i}; });
        var els = {card: cc && cc.el, back: d.card ? cc && cc.back : null, scrim: q("scrim")};
        xs.forEach(function(e){ els["x" + e.i] = e.c && e.c.el; });
        var an = {kind: "announce", reaction: !!d.reaction, side: "left", reveal: !!d.card, els: els,
          extras: xs.map(function(e){ return {from: poseOf(R("oppHand")), glimpse: laid(e.card, R("small", e.i)), to: poseOf(R("pile", seat))}; }),
          pose: {back: poseOf(R("oppHand", seat), 1), glimpse: gl, dest: dest},
          begin: function(){ live(true); if(cc) cc.el.style.opacity = "1"; xs.forEach(function(e){ if(e.c) e.c.el.style.opacity = "1"; }); },
          commit: function(){ live(false); drop(cc); xs.forEach(function(e){ drop(e.c); }); land(d); }};
        var ra = readyOf([cc].concat(xs.map(function(e){ return e.c; }))); if(ra) an.ready = ra;
        return [an];
      }
      case "note": {
        var first = d.card ? clone(d.card) : null, xs2 = (d.extras || []).map(function(x, i){ return {c: clone(x.card, {pitch: x.pitch}), card: x.card, i: i}; });
        var els2 = {card: first && first.el, back: first && first.back, scrim: q("scrim")};
        if(first) first.back.style.opacity = "0";
        xs2.forEach(function(e){ els2["x" + e.i] = e.c && e.c.el; });
        var nb = {kind: "announce", side: "left", reveal: !!d.card, els: els2, extras: xs2.map(function(e){ return {from: poseOf(R("oppHand")), glimpse: laid(e.card, R("small", e.i)), to: laid(e.card, R("wall", seat, e.i + 1))}; }),
          pose: {back: poseOf(R("oppHand", seat)), glimpse: lookOf(d.card, xs2), dest: laid(d.card, R("wall", seat, 0))},
          begin: function(){ live(true); if(first) first.el.style.opacity = "1"; xs2.forEach(function(e){ if(e.c) e.c.el.style.opacity = "1"; }); },
          commit: function(){ live(false); drop(first); xs2.forEach(function(e){ drop(e.c); }); }};
        var rn = readyOf([first].concat(xs2.map(function(e){ return e.c; }))); if(rn) nb.ready = rn;
        return [nb];
      }
      case "effect": {
        var fc = d.card ? clone(d.card) : null;
        if(fc) fc.back.style.opacity = "0";
        var eg = lookOf(d.card), eb = {kind: "announce", side: "left", reveal: !!d.card, look: !!d.look, fadeOut: !!d.stays, els: {card: fc && fc.el, back: fc && fc.back, scrim: q("scrim")}, extras: [],
          pose: {back: eg, glimpse: eg, dest: poseOf(R("chain"), .6)},
          begin: function(){ live(true); if(fc) fc.el.style.opacity = "1"; },
          commit: function(){ live(false); drop(fc); }};
        var re = readyOf([fc]); if(re) eb.ready = re;
        return [eb];
      }
      case "form": {
        var fw = o.face && o.face(d.was, d.seat), fn = o.face && o.face(d.now, d.seat), was = clone(fw || {name: d.was}), nw = clone(fn || {name: d.now}), fg = poseOf(R("glimpse", "mid")), tl = q("form"), sw = q("sweep"), swTop = null;
        var fb = {kind: "form", els: {dim: q("dim"), sweep: sw, title: tl, was: was && was.el, now: nw && nw.el}, pose: {glimpse: fg},
          begin: function(){ var fg = fb.pose.glimpse; live(true);
            if(tl){ var tb = tl.querySelector("b"), ts = tl.querySelector("small"), p = String(d.now).split(", "); if(ts) ts.textContent = seatName(d.seat, viewer, view) + (d.own ? " BECOME" : " BECOMES"); if(tb) tb.textContent = p[p.length - 1];
              tl.style.top = Math.round(fg.y + CARD_H * fg.s + 10) + "px"; }
            if(sw){ swTop = sw.style.top; sw.style.top = Math.round(fg.y + CARD_H * fg.s / 2) + "px"; } },
          commit: function(){ live(false); if(sw) sw.style.top = swTop || ""; drop(was); drop(nw); }};
        var rf = readyOf([was, nw]); if(rf) fb.ready = rf;
        return [fb];
      }
      case "pitch": {
        var cs = (d.cards || []).map(function(c, i){ return {card: c, c: clone(c), i: i}; }), els3 = {};
        cs.forEach(function(e){ els3["p" + e.i] = e.c.el; els3["pip" + e.i] = elOf("pip", seat); });
        return [{kind: "pitch", els: els3, cards: cs.map(function(e){ return {from: poseOf(d.own ? R("hand", e.card, e.i) : R("oppHand", seat)), pile: poseOf(R("pile", seat))}; }),
          begin: function(){ cs.forEach(function(e){ hide(e.card, true); e.c.el.style.opacity = "1"; }); },
          commit: function(){ cs.forEach(function(e){ drop(e.c); hide(e.card, false); }); land(d); }}];
      }
      case "block": {
        var bs = (d.cards || []).map(function(c, i){ return {card: c, c: clone(c), i: i}; }), els4 = {total: elOf("total", seat)};
        bs.forEach(function(e){ els4["b" + e.i] = e.c.el; els4["n" + e.i] = elOf("defNum", e.i); });
        return [{kind: "block", els: els4, blockers: bs.map(function(e){ return {from: poseOf(d.own ? R("hand", e.card, e.i) : R("oppHand", seat)), to: laid(e.card, R("wall", seat, e.i))}; }),
          begin: function(){ bs.forEach(function(e){ hide(e.card, true); e.c.el.style.opacity = "1"; }); },
          commit: function(){ bs.forEach(function(e){ drop(e.c); hide(e.card, false); }); land(d); }}];
      }
      case "arsenal": {
        var ac = clone(d.card, {faceDown: true});
        return [{kind: "arsenal", els: {card: ac && ac.el}, pose: {from: poseOf(d.own && d.card ? R("hand", d.card) : R("oppHand", seat)), to: poseOf(R("arsenal", seat))},
          begin: function(){ hide(d.card, true); if(ac) ac.el.style.opacity = "1"; }, commit: function(){ drop(ac); hide(d.card, false); land(d); }}];
      }
      /* what became of the blow (V3, ui/strike.js). Without damage (a concession, a clock) or without a defence there is no blow to show: words alone */
      case "hit": case "ko": case "prevent": case "tell": {
        var end = d.kind === "ko", st = (end ? !(d.dmg > 0) : d.kind === "tell" && !(d.stopped > 0 && d.power > 0)) ? {kind: "tell", els: {}, commit: function(){ land(d); }}
          : S.beat(d, {doc: doc, layer: layer, size: size, viewer: viewer, R: R, elOf: elOf, clone: clone, drop: drop, onLife: o.onContact, land: land});
        /* the end of the game is told alone: the notices leave as it falls. The word (DAWNBREAK) and the dimmed table are the page's (ui/flow.js) */
        if(end){ var bg = st.begin; st.begin = function(x){ if(pile) pile.clear(); if(bg) bg.call(st, x); }; }
        return [st];
      }
      case "change": case "lifegain":
        return [CH.beat(d, {doc: doc, layer: layer, size: size, viewer: viewer, R: R, elOf: elOf, clone: clone, drop: drop, onLife: o.onContact, land: land, drawn: o.drawn})];
      case "goagain":
        return [{kind: "goagain", els: {chip: elOf("chip", d.seat), ring: elOf("ring", d.seat), pip: elOf("apPip", d.seat)}, pose: {}, commit: function(){ land(d); }}];
      case "turn":
        return [{kind: "turn", faces: true, side: d.seat === viewer ? "right" : "left", flip: d.seat === viewer ? [180, 360] : [0, 180], els: {medal: elOf("medal"), banner: q("banner"), glow: elOf("glow", d.seat)},
          begin: function(){ var b = q("banner"); if(b){ var t = b.querySelector("b"); if(t) t.textContent = d.slab.line; b.classList.toggle("you", d.seat === viewer); } }, commit: function(){ land(d); }}];
      case "draw": {
        var n = Math.max(0, d.n | 0), cl = [], i2;
        for(i2 = 0; i2 < n; i2++){ var nc = d.own && d.cards && d.cards[i2]; cl.push(clone(nc || null, {faceDown: true})); }
        var els5 = {}; cl.forEach(function(c, i) { els5["c" + i] = c.el; els5["f" + i] = c.back; });
        return [{kind: "draw", els: els5, step: o.drawStep || 90,
          cards: cl.map(function(c, i){ return {from: poseOf(R("deck", d.seat)), to: poseOf(R("hand", d.cards && d.cards[i], i)), flip: !!(d.own && d.cards && d.cards[i])}; }),
          begin: function(){ cl.forEach(function(c){ c.el.style.opacity = "1"; }); }, commit: function(){ cl.forEach(drop); land(d); }}];
      }
      default: return [];     /* "again": a power restated, no motion */
    }
  }

  function play(descs){
    if(disposed) return [];
    var made = [];
    (descs || []).forEach(function(d){
      var bs = toBeats(d);
      if(bs.length) tell(d, bs[0]);
      bs.forEach(function(b){ var r = director.enqueue(b); if(r) made.push(r); });
      if(!bs.length && o.onLand) o.onLand(d);
    });
    return made;
  }
  return {
    hear: function(step){ return play(beatsFor(step, viewer, view)); },
    play: play,
    pile: pile,
    /* a finger resting on the table keeps the card AND the words: every notice's clock stops with the beat's */
    hold: function(on){ director.hold(on); if(pile) pile.hold(on); },
    dispose: function(){ disposed = true; if(pile) pile.dispose(); cards.slice().forEach(function(c){ if(c.parentNode) c.parentNode.removeChild(c); }); cards = []; }
  };
}

/* ============================================================
   the component (Preact + htm)
   ============================================================ */
var P = root.htmPreact || {};
var html = P.html, useEffect = P.useEffect, useRef = P.useRef;

function Announcer(props){
  var layer = useRef(null), mine = useRef(null), faces = useRef(null); faces.current = props.face || null;   /* the newest render's: it reads the newest state */
  useEffect(function(){
    var ctl = createAnnouncer({director: props.director, viewer: props.viewer, view: props.view, layer: layer.current, layout: props.layout,
      onHide: props.onHide, onLand: props.onLand, onContact: props.onContact, onTold: props.onTold, size: props.size, tune: props.tune, drawn: props.drawn, face: function(n, i){ return faces.current ? faces.current(n, i) : null; }});
    mine.current = ctl;
    if(props.api) props.api.current = ctl;
    if(props.onReady) props.onReady(ctl);
    return function(){ ctl.dispose(); if(props.api && props.api.current === ctl) props.api.current = null; };
  }, [props.director, props.viewer]);
  /* tap = skip, press-and-hold (150 ms) = keep it up until release (MOTION 4.3); only the scrim takes taps, and only while a beat shows */
  var holdT = useRef(null), kept = useRef(false), at = useRef(null), swiped = useRef(false);
  var d = props.director, keep = function(on){ if(mine.current) mine.current.hold(on); else d.hold(on); };
  var down = function(e){ kept.current = false; swiped.current = false; at.current = {x: e.clientX, y: e.clientY};
    holdT.current = setTimeout(function(){ kept.current = true; keep(true); }, 150); };
  /* a drag is not a tap: past 6 px (under the pager's 10 px lock, so the scrim lets go first) the press is neither a skip nor a hold, and the pager (ui/table.js) takes the finger (REVIEW-3 #3) */
  var move = function(e){ var s = at.current; if(!s || swiped.current) return;
    if(Math.abs(e.clientX - s.x) > 6 || Math.abs(e.clientY - s.y) > 6){ swiped.current = true; clearTimeout(holdT.current); if(kept.current){ keep(false); kept.current = false; } } };
  var up = function(){ clearTimeout(holdT.current); if(swiped.current){ swiped.current = false; return; } if(kept.current){ keep(false); kept.current = false; } else d.skip(); };
  var cancel = function(){ clearTimeout(holdT.current); swiped.current = false; if(kept.current){ keep(false); kept.current = false; } };
  return html`<div class="an-layer" data-b="announcer" ref=${layer}>
    <div class="an-scrim" onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${cancel}></div>
    <div class="an-pile" data-b="pile" role="log" aria-live="polite"></div>
    <div class="an-slab an-banner" data-b="banner"><b></b></div>
    <div class="an-dim"></div><div class="an-sweep"></div>
    <div class="an-form" data-b="form"><small></small><b></b></div>
  </div>`;
}

return {beatsFor: beatsFor, createAnnouncer: createAnnouncer, Announcer: Announcer, defaultLayout: defaultLayout, poseOf: poseOf, seatName: seatName, resultOf: resultOf, laid: laid, CARD_W: CARD_W, CARD_H: CARD_H};
});
