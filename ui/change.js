/* ============================================================
   CRESCENDO — ui/change.js  ·  DawnUIChange: NOTHING CHANGES SILENTLY (V4, the visual chapter, 2026-12-23; docs/crescendo/MOTION.md 3.20).

   A census of what a match changes against what the table showed (17 heroes, one game each): a permanent arrived 204 times and left 181, the
   commonest events there are, and both were a card that was suddenly there or suddenly not. Gear wore down 74 times and broke 68, in words only.
   This file compares the board before a step with the board after it and gives each difference a picture:
     arrive    a permanent drops into its slot when its own moment comes, not before
     leave     it stays where it stands until its moment, then breaks in two (destroyed), burns away (banished) or lifts off (anywhere else)
     wear      the piece of equipment that blocked cracks, and its defence counts down · broke: it cracks and falls apart
     discard, banish, mill, soul   the card itself, held a moment beside its owner's piles under one word that says what became of it
     away, back   an intimidated card, as a back: out of the hand, and into it again
     tick      a counter or an ally's life moved: the permanent nudges
     lifegain  the number, in green, flies into the life total: the hit's own road (ui/strike.js), without the blow

   THREE PARTS. `changes(step, viewer)` is PURE: the differences, in the engine's own terms. `slabOf` puts into words only what no other notice of
   the step has named, in the engine's own sentence where the feed has one. `kinds(H)` + `beat(d, env)` are the pictures, as in ui/strike.js.
   Styles: ui/change.css. The slots that wait (a card not yet arrived, one not yet gone) are ui/arena.js's.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIChange = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var node = typeof require === "function", V = root.DawnView || (node ? require("../engine/view.js") : null), G = root.DawnGame || (node ? require("../engine/game.js") : null);
var A = root.DawnAnnounce || (node ? require("../engine/announce.js") : null), S = root.DawnUIStrike || (node ? require("./strike.js") : null), N = root.DawnUINotices || (node ? require("./notices.js") : null);

/* ---------- what changed ---------- */
var PILES = ["grave", "banish", "soul"], WORD = {discard: "Discarded", banish: "Banished", mill: "Off the deck", soul: "To the soul", broke: "Destroyed", away: "Intimidated", back: "Back to hand"};
var key = function(c){ return c && c.uid != null ? String(c.uid) : null; };
function index(list){ var m = new Map(); (list || []).forEach(function(c){ var k = key(c); if(k != null) m.set(k, c); }); return m; }

function changes(step, viewer){
  var prev = step && step.prev, next = step && step.next, out = []; if(!prev || !next || !prev.sides || !next.sides) return out;
  var hid = V.hiddenUids(next, viewer), open = function(c){ return c && c.name && !c.hidden && !hid.has(key(c)) ? c : null; };
  /* drawn and discarded within one step (Bare Fangs, Gravy Bones): the two boards say "deck, then graveyard", only the feed says it was a discard */
  var fed = null, threw = function(c){ fed = fed || A.newShared(prev, next, viewer); return !!c.name && fed.some(function(t){ return new RegExp("discard(?:s|ed)? " + esc(c.name) + "\\b").test(t); }); };
  var where = function(k){ for(var i = 0; i < 2; i++) for(var z of ["grave", "banish", "hand", "deck", "soul", "gear", "board"]) if((next.sides[i][z] || []).some(function(c){ return key(c) === k; })) return z; return null; };
  /* the card being played (or paid for) is told by its own beat */
  var a = step.action || {}, pc = prev.pending && prev.pending.card, told = new Set([a.uid, pc && pc.uid].filter(function(u){ return u != null; }).map(String));
  [0, 1].forEach(function(seat){
    var p = prev.sides[seat] || {}, n = next.sides[seat] || {}, wall = [].concat(p.blockH || [], p.blockG || []).map(String);
    var gear = index(n.gear);
    (p.gear || []).forEach(function(g){ var k = key(g), m = gear.get(k); if(k == null || g.destroyed) return;
      var from = G.gearDef(g) | 0, to = m ? G.gearDef(m) | 0 : 0, it = {seat: seat, uid: g.uid, card: open(g), from: from, to: to, at: wall.indexOf(k)};
      if(!m || m.destroyed){ if(!m && where(k) !== "grave" && where(k) !== null) return; it.k = "broke"; out.push(it); }
      else if(to < from){ it.k = "wear"; out.push(it); } });
    var was = index(p.board), now = index(n.board), stay = 0;
    (p.board || []).forEach(function(b){ var k = key(b), m = now.get(k), c = b && (b.card || b); if(k == null) return;
      if(!m){ out.push({k: "leave", seat: seat, uid: b.uid, card: open(c) || c, to: where(k), slot: stay, ally: b.kind === "ally"}); return; }
      stay++;
      var cnt = function(s, x){ return JSON.stringify([(s.counters || {})[k] || 0, x.susp | 0]); }, hurt = b.kind === "ally" ? (G.allyLife(b) | 0) - (G.allyLife(m) | 0) : 0;
      if(hurt || cnt(p, b) !== cnt(n, m)) out.push({k: "tick", seat: seat, uid: b.uid, card: c, hurt: hurt}); });
    now.forEach(function(b, k){ if(!was.has(k)) out.push({k: "arrive", seat: seat, uid: b.uid, card: b.card || b}); });
    /* into a pile, from the hand, the deck or the arsenal. A blocker, a pitched card and the card being played have their own beats */
    var src = {hand: index(p.hand), deck: index(p.deck), arsenal: index([p.arsenal])};
    PILES.forEach(function(z){ var had = index(p[z]);
      (n[z] || []).forEach(function(c){ var k = key(c); if(k == null || had.has(k) || told.has(k) || wall.indexOf(k) >= 0) return;
        var from = src.hand.has(k) ? "hand" : src.deck.has(k) ? "deck" : src.arsenal.has(k) ? "arsenal" : null; if(!from) return;
        out.push({k: z === "grave" ? (from === "deck" && !threw(c) ? "mill" : "discard") : z, seat: seat, uid: c.uid, card: open(c), zone: from}); }); });
    var out0 = index(p.intimidated), out1 = index(n.intimidated), hand = index(n.hand);
    out1.forEach(function(c, k){ if(!out0.has(k)) out.push({k: "away", seat: seat, uid: c.uid, card: null, zone: "hand"}); });
    out0.forEach(function(c, k){ if(!out1.has(k) && hand.has(k)) out.push({k: "back", seat: seat, uid: c.uid, card: null}); });
  });
  return out;
}

/* ---------- the words, for what nothing else in the step has named ---------- */
var LEFT = /crumbles|runs out|is destroyed|destroys itself|goes down|pops|shatters?\b|no counters left|goes off/, esc = function(s){ return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
var cut = function(s){ return s.replace(/ — face-down in the graveyard.*$/, "").replace(/ — (?:the cost is|cost) paid.*$/, " to pay the cost").replace(/ of the \d+ it printed/, "").replace(/[ .]+$/, ""); };
/* why a card left: the feed's own sentence about it, with its name taken off the front. `lines`: the step's new public feed lines */
function whyOf(name, lines){
  var own = new RegExp("(?:^|: )" + esc(name) + "(?: —|:)? (.+)$");
  for(var t of lines){ var m = LEFT.test(t) && own.exec(t); if(m) return cut(m[1]); }
  return lines.some(function(t){ return new RegExp("destroys an? " + esc(name) + " to pay").test(t); }) ? "is destroyed to pay the cost" : null;
}
var GOES = {hand: "goes back to the hand", banish: "is banished", deck: "goes back into the deck"};
/* o: {said: every word the step's other notices show, nm(seat): the label's name, me, foe: {full, short}} -> {label, line, seat, fx, card} or null */
function slabOf(items, step, viewer, o){
  var said = String(o.said || "").toUpperCase(), lines = A.newShared(step.prev, step.next, viewer), groups = [];
  items.forEach(function(x){
    var back = x.k === "back", name = back ? "Intimidate" : x.card && x.card.name, text;
    if(!name || !back && said.indexOf(name.toUpperCase()) >= 0) return;
    if(x.k === "leave") text = whyOf(name, lines) || GOES[x.to] || "leaves the arena";
    else if(x.k === "broke") text = whyOf(name, lines) || "is destroyed";
    else if(x.k === "tick" && x.hurt > 0) text = "takes " + x.hurt;
    else if(x.k === "discard") text = "is discarded";
    else if(back) text = "card back to the hand";
    else return;
    var g = groups.find(function(y){ return y.name === name && y.seat === x.seat && y.text === text; });
    if(g) g.n++; else groups.push({name: name, seat: x.seat, text: text, n: 1, card: x.card, back: back});
  });
  if(!groups.length) return null;
  var g0 = groups[0], one = groups.length === 1, say = function(g){ return N.toReader(g.back ? g.n + (g.n > 1 ? " cards" : " card") + " back to the hand" : g.text, o.me, o.foe); };
  var line = one ? say(g0) : groups.slice(0, 3).map(function(g){ return g.name + (g.n > 1 ? " \u00d7" + g.n : "") + ": " + say(g).replace(/^./, function(c){ return c.toLowerCase(); }); }).join(" · ") + (groups.length > 3 ? " · and more" : "");
  return {label: o.nm(g0.seat) + " · " + (one ? g0.name.toUpperCase() + (g0.n > 1 && !g0.back ? " \u00d7" + g0.n : "") : "THE ARENA"), line: line, seat: g0.seat, fx: true, card: g0.card || null};
}
/* the descriptor ui/announce-view.js hands the table: one beat for the whole step, or null */
function tellOf(step, viewer, o){
  var items = changes(step, viewer); if(!items.length) return null;
  var slab = slabOf(items, step, viewer, o), d = {kind: "change", seat: items[0].seat, items: items}; if(slab){ d.slab = slab; d.card = slab.card; } return d;
}

/* ============================================================
   the planners. `b.parts`: what each picture does, already placed; roles are "<n><part>"
   ============================================================ */
var by = S.by, posed = S.posed;
function kinds(H){
  var it = H.it, ph = H.ph, cue = H.cue, K = {}, GAP = 55;
  var at = function(p, s, o, r){ return {transform: by(p.x, p.y, s, r), opacity: o}; }, O = {x: 0, y: 0};
  /* 3.20: one phase to come up (only where something has to), one for the change itself */
  K.change = {lane: "q", hooks: ["contact", "commit"], phases: [
    function(b, c){ var items = [];
      if(!c.rm) (b.parts || []).forEach(function(p, i){ var t = c.d(GAP) * i;
        if(p.go === "gear") items.push(it(i + "c", t, c.d(150), [at(O, 1.35, 0), at(O, 1.18, 1)], c.E.out), it(i + "d", t, c.d(150), [at(O, 1.35, 0), at(O, 1.18, 1)], c.E.out));
        else if(p.go === "card") items.push(it(i + "c", t, c.d(230), [at(p.from, p.from.s, .2), at(O, 1.12, 1)], c.E.out)); });
      return ph("up", items, []); },
    function(b, c){ var items = [], cues = [], snd = {}, f = function(ms){ return Math.round(c.f(ms) * (c.accel ? .6 : 1)); };   /* news, not a blow: behind a queue it hurries, as the notices' holds do */
      var sound = function(n, t, g){ if(!snd[n]){ snd[n] = 1; cues.push(cue(t, n, {gain: g})); } };
      (b.parts || []).forEach(function(p, i){ var t = (c.rm || c.skipping ? 0 : 40) * i, R = function(x){ return i + x; };
        if(c.rm){   /* no flight: each stands where it is, in its changed state, and fades */
          var shown = [{opacity: 0}, {opacity: 1, offset: .12}, {opacity: 1, offset: .8}, {opacity: 0}];
          if(p.go === "gear" || p.go === "card") ["c", "d", "t"].forEach(function(x){ items.push(it(R(x), 0, 700, shown, "linear")); });
          else if(p.go === "leave") items.push(it(R("a"), 0, 240, [{opacity: 1}, {opacity: 0}], "linear"), it(R("b"), 0, 240, [{opacity: 1}, {opacity: 0}], "linear"));
          else if(p.go === "arrive") items.push(it(R("e"), 0, 200, [{opacity: 0}, {opacity: 1}], "linear"));
          return; }
        if(p.go === "arrive"){
          sound("slap", t + f(150), .5);
          items.push(it(R("e"), t, f(300), [at({x: 0, y: -10}, 1.7, 0), at(O, .94, 1), at(O, 1, 1)].map(function(k, j){ return j === 1 ? Object.assign(k, {offset: .55}) : k; }), "linear"),
            it(R("f"), t + f(150), f(340), [{transform: by(0, 0, .9), opacity: 1}, {transform: by(0, 0, 1.45), opacity: 0}], c.E.out));
        } else if(p.go === "leave"){
          var far = p.to === "hand" || p.to === "deck", burn = p.to === "banish", up = p.own ? 1 : -1;
          sound(burn ? "prevent" : "block", t, .6);
          items.push(it(R("f"), t, f(380), [{transform: by(0, 0, .8), opacity: 0}, {transform: by(0, 0, 1.05), opacity: 1, offset: .25}, {transform: by(0, 0, 1.5), opacity: 0}], "linear"));
          [["a", -1], ["b", 1]].forEach(function(h){ var s = h[1];
            items.push(it(R(h[0]), t, f(520), far ? [at(O, 1, 1), at({x: 0, y: 70 * up}, .8, 0)] : burn ? [at(O, 1, 1), Object.assign(at({x: 0, y: -4}, 1.08, .9), {offset: .35}), at({x: 0, y: -30}, .86, 0)]
              : [at(O, 1, 1), Object.assign(at({x: 3 * s, y: 0}, 1.12, 1, 3 * s), {offset: .16}), Object.assign(at({x: 5 * s, y: 1}, 1.1, 1, 5 * s), {offset: .5}), at({x: 17 * s, y: 34}, .94, 0, 24 * s)], far ? c.E["in"] : "linear")); });
        } else if(p.go === "tick") items.push(it(R("e"), t, f(300), [{transform: by(0, 0, 1)}, {transform: by(0, p.own ? -5 : 5, 1.16), offset: .35}, {transform: by(0, 0, 1)}], c.E.out));
        else if(p.go === "gear"){
          var len = f(p.broke ? 820 : 760); sound("block", t, p.broke ? 1 : .7);
          items.push(it(R("t"), t, len, [at({x: 0, y: 8}, .8, 0), Object.assign(at(O, 1, 1), {offset: .16}), at(O, 1, 1)], "linear"));   /* the word stays: STAY, below */
          if(p.broke) [["c", -1], ["d", 1]].forEach(function(h){ var s = h[1];
            items.push(it(R(h[0]), t, len, [at(O, 1.18, 1), Object.assign(at({x: 2 * s, y: 0}, 1.24, 1, 2 * s), {offset: .1}), Object.assign(at({x: 6 * s, y: 1}, 1.18, 1, 5 * s), {offset: .55}), at({x: 26 * s, y: 52}, 1.06, 0, 30 * s)], "linear")); });
          else ["c", "d"].forEach(function(r){ items.push(it(R(r), t, len, [at(O, 1.18, 1), Object.assign(at({x: 5, y: 0}, 1.24, 1, 3), {offset: .08}), Object.assign(at({x: -3, y: 0}, 1.18, 1, -1.5), {offset: .18}), Object.assign(at(O, 1.18, 1), {offset: .28}), Object.assign(at(O, 1.18, 1), {offset: .84}), at(O, 1.05, 0)], "linear")); });
        } else if(p.go === "card"){
          sound("slap", t, .5);
          items.push(it(R("c"), t, f(780), [at(O, 1.12, 1), Object.assign(at(O, 1.12, 1), {offset: .7}), at(p.to, p.to.s, 0)], "linear"),
            it(R("t"), t, f(600), [at({x: 0, y: 6}, .8, 0), Object.assign(at(O, 1, 1), {offset: .2}), at(O, 1, 1)], "linear"));
        } });
      return ph("change", items, cues, {hook: "contact"}); }]};

  /* 3.9c LIFE GAINED: the hit's road without the blow. The number stands, flies into the life total, and the total rises as it lands */
  K.lifegain = {lane: "q", hooks: ["contact", "land", "commit"], phases: [
    function(b, c){ var P = b.pose || {}, p = P.at || O;
      var keys = c.rm ? [{transform: posed(p, 1), opacity: 0}, {transform: posed(p, 1), opacity: 1, offset: .15}, {transform: posed(p, 1), opacity: 1}] : [{transform: posed({x: p.x, y: p.y + 26}, .5), opacity: 0}, {transform: posed(p, 1.12), opacity: 1, offset: .4}, {transform: posed(p, 1), opacity: 1, offset: .6}, {transform: posed(p, 1), opacity: 1}];
      return ph("rise", [it("num", 0, c.rm ? 600 : c.f(430), keys, "linear"), c.rm ? null : it("glow", 0, c.f(430), [{transform: posed(p, .4), opacity: 0}, {transform: posed(p, 1), opacity: 1, offset: .5}, {transform: posed(p, 1.15), opacity: 0}], "linear")], [cue(0, "goagain", {gain: .6})], {hook: "contact"}); },
    function(b, c){ var P = b.pose || {}, p = P.at || O, q = P.life || p; return ph("travel", c.rm ? [] : [it("num", 0, c.d(230), [{transform: posed(p, 1), opacity: 1}, {transform: posed(q, P.fit || .3), opacity: 1}], c.E["in"])], []); },
    function(b, c){ var P = b.pose || {}, q = P.life || O, sx = function(x){ return {transform: "scaleX(" + S.r1(x == null ? 1 : x) + ")"}; }, items = [it("fill", 0, c.d(c.T.std), [sx(b.from), sx(b.to)], c.E.inout, {keep: true}), it("ghost", 0, c.d(c.T.std), [sx(b.from), sx(b.to)], c.E.inout, {keep: true})];
      if(!c.rm) items.push(it("num", 0, c.f(160), [{transform: posed(q, P.fit || .3), opacity: 1}, {transform: posed(q, (P.fit || .3) * 1.6), opacity: 0}], c.E.out));
      return ph("land", items, [], {hook: "land"}); }]};
  return K;
}

/* ============================================================
   the pictures of one step. env as in ui/strike.js, plus `own(seat)`
   ============================================================ */
/* J216: a word is read after its picture has gone. Behind a queue the picture is 0.5 s and the word was readable for 0.3 of it; now the word stays
   where it stood, over whatever comes next, for STAY ms (CSS: ui/change.css `.stay`) and the queue does not wait for it. A beat the player tapped away
   (under SEEN ms) leaves nothing, and the next change sweeps the last one's words */
var STAY = 460, SEEN = 200, late = [];
var sweep = function(){ late.splice(0).forEach(drop); }, drop = function(e){ if(e.parentNode) e.parentNode.removeChild(e); };
var MAX = 8;   /* past this many the rest change without a picture: a table is not a firework */
var RANK = {broke: 0, wear: 1, leave: 2, discard: 3, banish: 4, mill: 4, soul: 4, away: 5, back: 5, arrive: 6, tick: 7};
function beat(d, env){
  return d.kind === "lifegain" ? gain(d, env) : change(d, env);
}
function gain(d, env){
  var W = env.size.w, H = env.size.h, you = d.side === env.viewer, lf = env.R("life", d.side), bout = env.R("bout", d.side), px = S.size(Math.min(6, d.n), H), top = bout.y + bout.h + (H < 600 ? 52 : 64), made = [];
  var mk = function(cls, text, css){ if(!env.doc || !env.layer) return null; var e = env.doc.createElement("div"); e.className = "sk " + cls; if(text != null) e.textContent = text; for(var k in css) e.style[k] = css[k]; env.layer.appendChild(e); made.push(e); return e; };
  var b = {kind: "lifegain", n: d.n, from: d.from, to: d.to, els: {fill: env.elOf("fill", d.side), ghost: env.elOf("ghost", d.side)}, pose: {at: {x: you ? W * .3 : W * .7, y: Math.min(top + px, H * .4)}, life: {x: lf.x + lf.w / 2, y: lf.y + lf.h / 2}, fit: S.r1(Math.min(.5, (lf.h || 34) / px))}};
  b.els.glow = mk("sk-burst gain", null, {width: px * 2 + "px", height: px * 2 + "px"}); b.els.num = mk("sk-num gain", "+" + d.n, {fontSize: px + "px"});
  b.land = function(x){ if(env.onLife) env.onLife(d, x); };
  b.commit = function(){ made.forEach(function(e){ if(e.parentNode) e.parentNode.removeChild(e); }); env.land(d); };
  return b;
}
function change(d, env){
  var R = env.R, els = {}, parts = [], clones = [], made = [], cracks = [], lane = {};
  var items = d.items.slice().sort(function(a, b){ return RANK[a.k] - RANK[b.k]; }).slice(0, MAX);
  var put = function(e, r){ e.style.left = r.x + "px"; e.style.top = r.y + "px"; e.style.width = r.w + "px"; e.style.height = r.h + "px"; };
  var copy = function(card, r, cls){ var w = env.clone(card); if(!w) return null; w.el.className += " cg " + cls; put(w.el, r); clones.push(w); return w.el; };
  var tag = function(word, r, cls, row){ if(!env.doc || !env.layer) return null; var e = env.doc.createElement("div"); e.className = "cg-tag " + cls; var s = env.doc.createElement("b"); s.textContent = word; e.appendChild(s); put(e, {x: r.x + r.w / 2 - 60, y: r.y + r.h * [.74, .36, -.02][(row || 0) % 3], w: 120, h: 20}); env.layer.appendChild(e); made.push(e); return e; };
  items.forEach(function(x){
    var i = parts.length, own = x.seat === env.viewer, u = String(x.uid).replace(/["\\]/g, ""), p = null;
    if(x.k === "arrive" || x.k === "tick"){ p = {go: x.k, own: own}; els[i + "e"] = '.arenahit[data-perm~="' + u + '"]'; els[i + "f"] = '.arenahit[data-perm~="' + u + '"] .pfx'; }
    else if(x.k === "leave"){ p = {go: "leave", to: x.to, own: own}; ["a", "b"].forEach(function(h){ els[i + h] = '[data-gone="' + u + '"] .half-' + h; }); els[i + "f"] = '[data-gone="' + u + '"] .pfx'; }
    else {
      var z = R("grave", x.seat), n = lane[x.seat] = (lane[x.seat] || 0) + 1, gear = x.k === "wear" || x.k === "broke";
      /* gear stands where it blocked; anything else beside its owner's piles, one step further in for each card before it */
      var r = gear && x.at >= 0 ? R("wall", x.seat, x.at) : {x: z.x - (n - 1) * (z.w + 20) - 14, y: z.y + z.h * (own ? .1 : .42), w: z.w, h: z.h};   /* J215: yours inside your own half. Raised over the seam it lay on the cue ("YOUR MOVE") */
      if(n > 1 && z.x > -1000 && r.x < 8 && !(gear && x.at >= 0)) return;
      if(gear){
        p = {go: "gear", broke: x.k === "broke"};
        [["c", "half-a"], ["d", "half-b"]].forEach(function(h){ var e = els[i + h[0]] = copy(x.card, r, h[1]); if(!e) return; var k = env.doc.createElement("i"); k.className = "cg-crack"; e.appendChild(k); cracks.push(k); });
        els[i + "t"] = tag(p.broke ? WORD.broke : x.from + " \u2192 " + x.to + " defense", r, p.broke ? "bad" : "def", n - 1);
      } else {
        var h = x.zone === "hand" || x.k === "back" ? (own ? R("hand", {uid: x.uid}, 0) : R("oppHand", x.seat)) : z;
        var there = {x: h.x + h.w / 2 - r.x - r.w / 2, y: h.y + h.h / 2 - r.y - r.h / 2, s: S.r1(Math.max(.4, h.w / r.w))}, pile = {x: z.x - r.x, y: z.y - r.y, s: .8};
        p = x.k === "back" ? {go: "card", from: pile, to: there} : {go: "card", from: there, to: pile};
        els[i + "c"] = copy(x.card, r, x.k === "banish" ? "burn" : ""); els[i + "t"] = tag(WORD[x.k], r, x.k);
      }
    }
    if(p) parts.push(p);
  });
  var t0 = 0, out = {kind: "change", els: els, parts: parts, contact: function(){ t0 = Date.now(); sweep(); cracks.forEach(function(k){ k.style.opacity = "1"; }); },
    commit: function(){
      if(!t0 || Date.now() - t0 < SEEN) made.forEach(drop);
      else if(made.length){ made.forEach(function(e){ e.className += " stay"; late.push(e); });
        var go = setTimeout(function(){ made.forEach(function(e){ var i = late.indexOf(e); if(i >= 0) late.splice(i, 1); drop(e); }); }, STAY); if(go && go.unref) go.unref(); }
      clones.forEach(env.drop); env.land(d); }};
  /* the slots that wait are drawn by the page a moment after the step is heard: the beat waits for that one frame */
  if(env.drawn) out.ready = env.drawn();
  return out;
}

return {changes: changes, tellOf: tellOf, whyOf: whyOf, kinds: kinds, beat: beat, MAX: MAX};
});
