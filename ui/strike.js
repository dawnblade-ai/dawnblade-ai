/* ============================================================
   CRESCENDO — ui/strike.js  ·  DawnUIStrike: FOLLOW THE NUMBER (V3, the visual chapter, 2026-12-23; docs/crescendo/MOTION.md 3.9, 3.10, 3.18).

   What became of an attack was a small "-3" under a notice, and a full block drew nothing. One rule now tells all of it: the number leaves the
   card, and what stops it is what happened.
     hit       it slams in on the VICTIM'S side, sized by the damage, a slash through it, and flies into the life total, which drops as it lands
     deflect   a full block: it breaks in two on a shield that wears the wall's defence; the blockers brace, the attack is thrown back
     prevent   a ring of light takes it and it fades: no stop, no shake (CR 7.5.5: prevented damage is not a hit)
     lethal    it fills the table, crossed by two slashes, and the whole world holds still

   TWO HALVES. `kinds(H)` is PURE: the director's planners for these beats, built from the director's own helpers `H` (ui/director.js stays the
   one file that animates, and hands them over). `beat(d, env)` makes the pictures for one descriptor of ui/announce-view.js and takes them away
   on commit. The attack is the card standing on the chain itself; the blockers have left the table by now (the damage step files them), so
   theirs are copies. Nothing here says what `beatsFor` did not. Styles: ui/strike.css.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIStrike = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var MAX_WALL = 4;
/* the same three weights as the hit-stop: 1-2 light, 3-6 middling, 7 and up heavy */
function tier(dmg){ return dmg >= 7 ? 3 : dmg >= 3 ? 2 : 1; }
/* how large the number stands, in px; `room` is the stage's height, so a short phone's is smaller */
function size(dmg, room){ return Math.round(Math.min(64 + 9 * Math.max(1, dmg), 148) * Math.min(1, Math.max(.72, (room || 700) / 700))); }

/* ============================================================
   the planners. Every picture is placed by its CENTRE: its element sits at 0,0 and `at` carries it there
   ============================================================ */
function r1(x){ return Math.round(x * 100) / 100; }
function posed(p, s, r, sx){ return "translate3d(" + r1(p.x) + "px," + r1(p.y) + "px,0) translate(-50%,-50%) rotate(" + r1(r || 0) + "deg) scale(" + r1(s * (sx == null ? 1 : sx)) + "," + r1(s) + ")"; }
function by(dx, dy, s, r){ return "translate3d(" + r1(dx) + "px," + r1(dy) + "px,0) rotate(" + r1(r || 0) + "deg) scale(" + r1(s == null ? 1 : s) + ")"; }

function kinds(H){
  var it = H.it, ph = H.ph, cue = H.cue, STILL = by(0, 0);
  /* the attack draws back and goes: `P.go` is where it is at contact, from where it stands */
  function strike(b, c, more){
    var g = (b.pose || {}).go, items = more ? more(c) : [];
    if(!c.rm && g){
      var m = Math.sqrt(g.x * g.x + g.y * g.y) || 1, w = c.d(c.T.fast), back = by(-g.x / m * 12, -g.y / m * 12, .98, -g.r / 3);
      items.push(it("attacker", 0, w, [{transform: STILL}, {transform: back}], c.E.out));
      items.push(it("attacker", w, c.d(90), [{transform: back}, {transform: by(g.x, g.y, g.s, g.r)}], c.E["in"]));
    }
    return ph("strike", items, []);
  }
  function recoil(b, c, hs, past){
    var g = (b.pose || {}).go; if(!g) return null;
    return it("attacker", 0, hs + c.d(c.T.std + 40), [{transform: by(g.x, g.y, g.s, g.r)}, {transform: by(g.x, g.y, g.s, g.r), offset: hs / (hs + c.d(c.T.std + 40) || 1)},
      {transform: by(-g.x * past, -g.y * past, 1, -g.r * past), offset: Math.min(.99, hs / (hs + c.d(c.T.std + 40) || 1) + .3)}, {transform: STILL}], "ease-out");
  }
  var SLAM = function(p, s){ return [{transform: posed(p, s * 2.1), opacity: 0}, {transform: posed(p, s * .93), opacity: 1, offset: .55}, {transform: posed(p, s), opacity: 1}]; };
  var SHOWN = function(p, s){ return [{transform: posed(p, s), opacity: 0}, {transform: posed(p, s), opacity: 1, offset: .12}, {transform: posed(p, s), opacity: 1, offset: .8}, {transform: posed(p, s), opacity: 0}]; };
  /* a slash is laid from its middle outward and is gone; a burst opens behind the number */
  function slash(role, p, r, t0, dur, c){ return it(role, t0, dur, [{transform: posed(p, 1, r, 0), opacity: 1}, {transform: posed(p, 1, r, 1), opacity: 1, offset: .3}, {transform: posed(p, 1, r, 1.02), opacity: 1, offset: .55}, {transform: posed(p, .5, r, 2.1), opacity: 0}], "linear"); }
  function burst(p, dur, c){ return it("burst", 0, dur, [{transform: posed(p, .25, -8), opacity: 1}, {transform: posed(p, 1, 0), opacity: 1, offset: .3}, {transform: posed(p, 1.22, 4), opacity: 0}], "linear"); }

  var K = {};

  /* 3.9 THE HIT. strike 210 · contact: hit-stop, the number stands · it flies into the life total · it lands: the life drops, the bar drains */
  K.hit = {lane: "q", hooks: ["contact", "land", "commit"], phases: [
    function(b, c){ return strike(b, c); },
    function(b, c){
      var P = b.pose || {}, p = P.at || {x: 0, y: 0}, dmg = Math.max(1, b.dmg || 1), items = [], cues = [cue(0, H.hitCue(dmg), b.link > 1 ? {link: b.link, dark: b.dark} : null)], o = {hook: "contact"};
      if(c.rm){ items.push(it("num", 0, 700, SHOWN(p, 1), "linear")); if(P.go) items.push(it("slash", 0, 700, SHOWN(p, 1).map(function(k){ return Object.assign({}, k, {transform: posed(p, 1, P.tilt)}); }), "linear")); o.len = 240; return ph("contact", items, cues, o); }
      var hs = c.hs(H.hitstopFor(c.T, dmg)), sh = H.shakeSpec(dmg), k = [.5, .75, 1][tier(dmg) - 1];
      items.push(it("num", 0, c.f(130), SLAM(p, 1), "linear"), burst(p, hs + c.f(280), c));
      if(P.go){ items.push(slash("slash", p, P.tilt, 0, hs + c.f(300), c)); if(tier(dmg) > 2) items.push(slash("slash2", p, -P.tilt, c.skipping ? 0 : c.f(50), hs + c.f(300), c)); }
      items.push(it("edge", 0, hs + c.f(420), [{opacity: 0}, {opacity: k, offset: .12}, {opacity: k, offset: .4}, {opacity: 0}], "linear"));
      (b.wall || []).forEach(function(w, i){ items.push(it("w" + i, 0, c.f(280), [{transform: STILL, opacity: 1}, {transform: by(34 + 26 * i, 26 - 18 * i, .96, 16 + 9 * i), opacity: 0}], c.E.out)); });   /* a wall it went through */
      items.push(it("world", hs, c.f(sh.dur), H.shakeKeyframes(sh), "linear"), recoil(b, c, hs, 0));
      o.len = hs + c.f(230);   /* the shake runs on under the flight */
      return ph("contact", items, cues, o);
    },
    function(b, c){ var P = b.pose || {}, p = P.at || {x: 0, y: 0}, q = P.life || p;
      return ph("travel", c.rm ? [] : [it("num", 0, c.d(210), [{transform: posed(p, 1), opacity: 1}, {transform: posed(q, P.fit || .3), opacity: 1}], c.E["in"])], []); },
    function(b, c){ var P = b.pose || {}, q = P.life || {x: 0, y: 0}, items = [it("flash", 0, c.rm ? c.fade() : c.f(140), H.fadeKf(.9, 0), c.rm ? "linear" : c.E.out)];
      if(!c.rm) items.push(it("num", 0, c.f(110), [{transform: posed(q, P.fit || .3), opacity: 1}, {transform: posed(q, (P.fit || .3) * 1.5), opacity: 0}], c.E.out));
      if(!c.rm && b.from != null && b.to != null) items.push(it("ghost", 0, c.d(c.T.ghostDrain), [{transform: "scaleX(" + r1(b.from) + ")"}, {transform: "scaleX(" + r1(b.to) + ")"}], c.E.inout, {keep: true}));
      return ph("land", items, [], c.rm ? {hook: "land", len: 460} : {hook: "land"}); }],
    merge: function(a, b){   /* hits in the same moment are one hit: one stop, one shake, one number that reads the sum (3.9) */
      if(a.side !== b.side) return false;
      a.dmg = (a.dmg || 0) + (b.dmg || 0);
      if(b.to != null) a.to = b.to;
      if(a.from == null && b.from != null) a.from = b.from;
      return true;
    }};

  /* 3.9b THE FULL BLOCK. The shield is up before the blow; the number breaks on it, the attack is thrown back, the wall stands, then all of it goes */
  var HALF = [[-15, 15, -13], [13, -13, 12]];
  K.deflect = {lane: "q", hooks: ["contact", "commit"], phases: [
    function(b, c){ return strike(b, c, function(){
      var P = b.pose || {}, p = P.at || {x: 0, y: 0}, f = P.from || p, w = c.d(c.T.fast), l = c.d(90), items = [];
      if(c.rm) return items;
      items.push(it("shield", 0, w + l, [{transform: posed(P.shield || p, 1.7), opacity: 0}, {transform: posed(P.shield || p, 1), opacity: 1}], c.E.out));
      ["num", "num2"].forEach(function(r){ items.push(it(r, w, l, [{transform: posed(f, .45), opacity: 0}, {transform: posed(p, 1), opacity: 1}], c.E["in"])); });
      return items; }); },
    function(b, c){
      var P = b.pose || {}, p = P.at || {x: 0, y: 0}, s = P.shield || p, items = [], cues = [cue(0, "block")], o = {hook: "contact"};
      if(c.rm){ items.push(it("shield", 0, 700, SHOWN(s, 1), "linear"), it("word", 0, 700, SHOWN(P.word || s, 1), "linear"));
        [0, 1].forEach(function(i){ var q = {x: p.x + HALF[i][0], y: p.y + HALF[i][1]}; items.push(it(i ? "num2" : "num", 0, 700, SHOWN(q, 1).map(function(k){ return Object.assign({}, k, {transform: posed(q, 1, HALF[i][2])}); }), "linear")); });
        return ph("contact", items, cues, o); }
      var hs = c.hs(c.T.hitstopLight), fly = c.f(480);
      items.push(burst(p, hs + c.f(220), c));
      items.push(it("shield", 0, hs + c.f(200), [{transform: posed(s, 1)}, {transform: posed(s, 1.16), offset: .35}, {transform: posed(s, 1)}], c.E.out));
      [0, 1].forEach(function(i){ var h = HALF[i], q = {x: p.x + h[0], y: p.y + h[1]};
        items.push(it(i ? "num2" : "num", hs, fly, [{transform: posed(p, 1), opacity: 1}, {transform: posed(q, 1, h[2]), opacity: 1, offset: .16}, {transform: posed({x: q.x - 3, y: q.y + 3}, 1, h[2] * 1.15), opacity: 1, offset: .6}, {transform: posed({x: p.x + h[0] * 3.2 - 14, y: q.y + 44}, .9, h[2] * 3.4), opacity: 0}], "linear")); });
      items.push(it("word", hs, c.f(130), [{transform: posed(P.word || s, 1.5), opacity: 0}, {transform: posed(P.word || s, 1), opacity: 1}], c.E.out));
      (b.wall || []).forEach(function(w, i){ items.push(it("w" + i, 0, hs + c.f(220), [{transform: by(0, 0)}, {transform: by(9, 0, 1, 1.5), offset: .3}, {transform: by(0, 0)}], c.E.out)); });
      items.push(recoil(b, c, hs, .55));
      o.len = hs + fly;
      return ph("contact", items, cues, o);
    },
    function(b, c){ if(c.rm) return ph("leave", [], []);
      var P = b.pose || {}, d = c.f(140), s = P.shield || P.at || {x: 0, y: 0}, items = [it("shield", 0, d, [{transform: posed(s, 1), opacity: 1}, {transform: posed(s, .92), opacity: 0}], "linear"), it("word", 0, d, [{transform: posed(P.word || s, 1), opacity: 1}, {transform: posed(P.word || s, 1), opacity: 0}], "linear")];
      (b.wall || []).forEach(function(w, i){ items.push(it("w" + i, 0, d, H.fadeKf(1, 0), "linear")); });
      return ph("leave", items, []); }]};

  /* 3.10 PREVENTION: a ring opens, the number goes pale in it and is gone. Gentle on purpose */
  K.prevent = {lane: "q", hooks: ["contact", "commit"], phases: [
    function(b, c){ return strike(b, c, function(){ var P = b.pose || {}, p = P.at || {x: 0, y: 0}, f = P.from || p, w = c.d(c.T.fast);
      return c.rm || !P.go ? [] : [it("num", w, c.d(90), [{transform: posed(f, .45), opacity: 0}, {transform: posed(p, 1), opacity: 1}], c.E["in"])]; }); },
    function(b, c){
      var P = b.pose || {}, p = P.at || {x: 0, y: 0}, wd = P.word || p, items = [it("flash", 0, c.rm ? c.fade() : c.f(c.T.std), H.fadeKf(.5, 0), c.E.out)], o = {hook: "contact"};
      if(c.rm) items.push(it("ring", 0, 700, SHOWN(p, 1), "linear"), it("num", 0, 700, SHOWN(p, 1), "linear"), it("word", 0, 700, SHOWN(wd, 1), "linear"));
      else items.push(it("ring", 0, 700, [{transform: posed(p, .35), opacity: 0}, {transform: posed(p, 1), opacity: 1, offset: .22}, {transform: posed(p, 1.05), opacity: 1, offset: .7}, {transform: posed(p, 1.2), opacity: 0}], "linear"),
        it("num", 0, 700, [{transform: posed(p, 1), opacity: 1}, {transform: posed(p, .9), opacity: .85, offset: .3}, {transform: posed({x: p.x, y: p.y - 6}, .72), opacity: .3, offset: .7}, {transform: posed({x: p.x, y: p.y - 12}, .6), opacity: 0}], "linear"),
        it("word", 0, 700, [{transform: posed({x: wd.x, y: wd.y + 10}, .8), opacity: 0}, {transform: posed(wd, 1), opacity: 1, offset: .25}, {transform: posed(wd, 1), opacity: 1, offset: .8}, {transform: posed({x: wd.x, y: wd.y - 10}, 1), opacity: 0}], "linear"), recoil(b, c, 0, 0));
      return ph("prevent", items, [cue(0, "block"), cue(120, "prevent")], o);
    }]};

  /* 3.18a THE LETHAL BLOW, before the dawn: total stillness, then the world shakes and the life is 0. The result (`ko`) is the page's own beat */
  K.lethal = {lane: "q", hooks: ["contact", "land", "commit"], phases: [
    function(b, c){ return strike(b, c); },
    function(b, c){
      var P = b.pose || {}, p = P.at || {x: 0, y: 0}, items = [], cues = [cue(0, "hit7", {gain: 1, link: b.link, dark: b.dark})], o = {hook: "contact"};
      if(c.rm){ items.push(it("num", 0, 900, SHOWN(p, 1), "linear"), it("word", 0, 900, SHOWN(P.word || p, 1), "linear"));
        ["slash", "slash2"].forEach(function(r, i){ items.push(it(r, 0, 900, SHOWN(p, 1).map(function(k){ return Object.assign({}, k, {transform: posed(p, 1, i ? -P.tilt : P.tilt)}); }), "linear")); });
        o.len = 240; return ph("contact", items, cues, o); }
      var hs = c.hs(c.T.hitstopKo);
      items.push(it("num", 0, c.f(130), SLAM(p, 1), "linear"), it("edge", 0, hs + c.f(620), [{opacity: 0}, {opacity: 1, offset: .08}, {opacity: 1, offset: .7}, {opacity: 0}], "linear"));
      ["slash", "slash2"].forEach(function(r, i){ var a = i ? -P.tilt : P.tilt;
        items.push(it(r, i && !c.skipping ? c.f(70) : 0, hs + c.f(480), [{transform: posed(p, 1, a, 0), opacity: 1}, {transform: posed(p, 1, a, 1), opacity: 1, offset: .16}, {transform: posed(p, 1, a, 1.02), opacity: 1, offset: .6}, {transform: posed(p, .3, a, 3.4), opacity: 0}], "linear")); });
      o.len = hs;
      return ph("contact", items, cues, o);
    },
    function(b, c){
      var P = b.pose || {}, p = P.at || {x: 0, y: 0}, wd = P.word || p, items = [it("flash", 0, c.rm ? c.fade() : c.f(140), H.fadeKf(.9, 0), "linear")], o = {hook: "land"};
      if(c.rm){ o.len = 660; return ph("land", items, [], o); }
      items.push(it("world", 0, c.f(H.KO_SHAKE.dur), H.shakeKeyframes(H.KO_SHAKE), "linear"), burst(p, c.f(420), c), recoil(b, c, 0, 0));
      items.push(it("num", 0, c.f(640), [{transform: posed(p, 1), opacity: 1}, {transform: posed(p, 1.1), opacity: 1, offset: .75}, {transform: posed(p, 1.3), opacity: 0}], "linear"));
      items.push(it("word", 0, c.f(640), [{transform: posed(wd, 1.6), opacity: 0}, {transform: posed(wd, 1), opacity: 1, offset: .2}, {transform: posed(wd, 1), opacity: 1, offset: .72}, {transform: posed(wd, 1.06), opacity: 0}], "linear"));
      if(b.from != null && b.to != null) items.push(it("ghost", 0, c.d(c.T.ghostDrain), [{transform: "scaleX(" + r1(b.from) + ")"}, {transform: "scaleX(" + r1(b.to) + ")"}], c.E.inout, {keep: true}));
      return ph("land", items, [], o);
    }]};
  return K;
}

/* ============================================================
   the pictures of one outcome. env: {doc, layer, R (layout.rect), elOf, clone, drop, onLife, land, viewer}
   ============================================================ */
var ATTACK = '[data-b="attack"]';   /* the card on the chain, wherever the table has it when the blow falls */
function mid(r){ return {x: r.x + r.w / 2, y: r.y + r.h / 2}; }

function beat(d, env){
  var R = env.R, W = env.size.w, H = env.size.h, made = [], walls = [];
  var side = d.side != null ? d.side : d.seat, you = side === env.viewer, chain = R("chain"), bout = R("bout", side), c0 = mid(chain), on = chain.x > -1000;
  var mk = function(cls, text, css){
    if(!env.doc || !env.layer) return null;
    var e = env.doc.createElement("div"); e.className = "sk " + cls; if(text != null) e.textContent = text;
    for(var k in css) e.style[k] = css[k];
    env.layer.appendChild(e); made.push(e); return e;
  };
  var kind = d.kind === "ko" ? "lethal" : d.kind === "tell" ? "deflect" : d.kind, dmg = Math.max(0, d.dmg | 0);
  var top = bout.y + bout.h + (H < 600 ? 52 : 64), px = kind === "lethal" ? Math.round(size(10, H) * 1.3) : size(kind === "hit" ? dmg : Math.min(5, d.power || 3), H);
  /* the blow lands on the victim's side of the table, in the open ground between the notices and the chain; the last one in the middle of it */
  var p = {x: kind === "lethal" ? W / 2 : you ? W * .3 : W * .7, y: Math.max(top + px / 2, (top + chain.y + chain.h * (on ? .35 : 0)) / 2)};
  if(!on) p.y = H * .36;
  var tilt = you ? 24 : -24, els = {flash: env.elOf("flash", side), ghost: env.elOf("ghost", side), world: env.elOf("world")}, pose = {at: p, tilt: tilt, from: c0};
  if(d.attacker && on){ els.attacker = ATTACK; pose.go = {x: (p.x - c0.x) * .34, y: (p.y - c0.y) * .4, s: 1.1, r: you ? -5 : 5}; }
  var wall = (d.wall || []).slice(0, MAX_WALL);
  var b = {kind: kind, side: side, els: els, pose: pose, wall: wall, link: d.link || 0, dark: you};   /* `link`, `dark`: what the blow sounds like (ui/audio.js, the climb) */

  if(kind === "deflect"){
    var w0 = mid(R("wall", side, 0)), w1 = mid(R("wall", side, Math.max(0, wall.length - 1))), sh = Math.round(Math.min(chain.h * .92, 146));
    var s = {x: Math.min((w0.x + w1.x) / 2 + 12, W - 90 - sh * .4), y: c0.y - 10};
    if(!on) s = p;   /* a board page lies over the table: the shield stands where the number would */
    pose.shield = s; pose.at = p = {x: s.x - sh * .62, y: s.y - 6}; pose.word = {x: s.x, y: s.y - sh * .5};
    if(d.attacker && on) pose.go = {x: 30, y: -2, s: 1.05, r: 4};
    px = Math.round(sh * .76);
    els.shield = mk("sk-shield", null, {width: Math.round(sh * .84) + "px", height: sh + "px"});
    if(els.shield && d.stopped){ var n = env.doc.createElement("b"); n.textContent = d.stopped; n.style.fontSize = Math.round(sh * .46) + "px"; els.shield.appendChild(n); }
    els.burst = mk("sk-burst pale", null, {width: sh + "px", height: sh + "px"});
    els.num = mk("sk-num h1", d.power, {fontSize: px + "px"}); els.num2 = mk("sk-num h2", d.power, {fontSize: px + "px"});
    els.word = mk("sk-word pale", "Blocked");
  } else if(kind === "prevent"){
    pose.word = {x: p.x, y: p.y + px * .86};
    els.ring = mk("sk-ring", null, {width: Math.round(px * 1.6) + "px", height: Math.round(px * 1.6) + "px"});
    els.num = d.power ? mk("sk-num ward", d.power, {fontSize: px + "px"}) : null;
    els.word = mk("sk-word ward", "Prevented");
  } else {
    var ko = kind === "lethal", t = ko ? 3 : tier(dmg), len = Math.round(W * (ko ? 1.5 : [.6, .8, 1.05][t - 1]));
    var lf = R("life", side); pose.life = mid(lf); pose.fit = r1(Math.min(.5, (lf.h || 34) / px));
    if(els.world == null) delete els.world;
    if(you || ko) els.edge = mk("sk-edge" + (ko && !you ? " dawn" : ""));
    els.burst = mk("sk-burst" + (ko ? " dawn" : ""), null, {width: Math.round(px * 1.9) + "px", height: Math.round(px * 1.9) + "px"});
    if(d.attacker || ko){ [0, 1].forEach(function(i){ els[i ? "slash2" : "slash"] = mk("sk-slash t" + t + (ko ? " dawn" : ""), null, {width: len + "px"}); }); }
    els.num = mk("sk-num" + (ko ? " dawn" : ""), "\u2212" + dmg, {fontSize: px + "px"});
    if(ko){ pose.word = {x: p.x, y: p.y + px * .62}; els.word = mk("sk-word dawn", "Lethal"); }
    b.dmg = dmg; b.from = d.from; b.to = d.to;
    /* hits that joined this one while it waited: the number reads the sum, at the sum's size */
    b.contact = function(bb){ if(els.num){ els.num.textContent = "\u2212" + bb.dmg; if(!ko && bb.dmg !== dmg) els.num.style.fontSize = size(bb.dmg, H) + "px"; } };
    b.land = function(bb){ if(env.onLife) env.onLife(d, bb); };
  }
  /* the blockers, where they stood a moment ago */
  if(on) wall.forEach(function(c, i){ var r = R("wall", side, i), w = env.clone(c); if(!w) return;
    w.el.className += " sk-wall" + (c.hz ? " hz" : ""); w.el.style.left = r.x + "px"; w.el.style.top = r.y + (i % 2 ? -6 : 8) + (c.hz ? r.w * .34 : 0) + "px"; w.el.style.width = r.w + "px"; w.el.style.height = r.h + "px"; w.el.style.zIndex = i ? "1" : "2";
    els["w" + i] = w.el; walls.push(w); });
  b.begin = function(){ walls.forEach(function(w){ w.el.style.opacity = "1"; }); };
  b.commit = function(){ made.forEach(function(e){ if(e.parentNode) e.parentNode.removeChild(e); }); made = []; walls.forEach(env.drop); env.land(d); };
  return b;
}

return {kinds: kinds, beat: beat, size: size, tier: tier, by: by, posed: posed, r1: r1};
});
