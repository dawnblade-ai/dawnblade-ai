/* ============================================================
   ui/moments.js — DawnUIMoments: HIGHLIGHTS (A3, v9.35; docs/AFTER-THE-GAME.md section 4). The few moments of a finished game worth seeing again, each
   with one button that plays it on the real table (ui/replay.js).
   PICKED BY ARITHMETIC over the count (ui/tally.js), never by the AI, and never a verdict: "the biggest hit", not "a good hit". From both sides: a great
   block by the computer is a highlight too. A figure that two moments share is nobody's highlight.
     momentsOf(c, foe, me?)     the count in, at most five out, in the order they happened: {k: [labels], title, say, turn, face, by, span: {from, to} | null, at: {from, to}}
                       `span` is where the attack was played and where it landed (places in the record); null: the whole turn is the moment.
                       `at` is never null (a link opens there, ui/send.js): of a turn, from its first attack to where its last one landed. `me`: seat 0's name when it is not "You"
     List({c, foe, me?, onWatch(turn, c, span), onSend(moment, its place), onRead})      the tab (no buttons without `onWatch`: a kept game of an older version)
   Loaded with Look back (ui/lazy.js, group "review").
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIMoments = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var P = root.htmPreact || {}, html = P.html;
var MOST = 5, BEHIND = 5, MANY = 4;

/* the one that stands clear: the largest, and no other as large */
function clear(xs, of, least){
  var best = null, n = Math.max(0, (least || 1) - 1), tie = false;
  xs.forEach(function(x){ var v = of(x); if(v > n){ n = v; best = x; tie = false; } else if(v === n) tie = true; });
  return best && !tie ? best : null;
}
function list(xs){ return xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]; }

function momentsOf(c, foe, me){
  var hits = [], seats = [], who = function(s){ return s ? foe : me || "You"; }, out = [];
  c.turns.forEach(function(t){
    t.hits.forEach(function(h){ hits.push({h: h, t: t}); });
    [0, 1].forEach(function(s){ var mine = t.hits.filter(function(h){ return h.by === s; }); if(mine.length) seats.push({t: t, s: s, hits: mine, sent: t.seat[s].sent, n: mine.filter(function(h){ return h.attack; }).length}); });
  });
  var all = function(x){ return x.h.sent; }, stopped = function(x){ return x.h.blocked + x.h.prevented; };
  var hit = function(k, x, title, say){ if(x) out.push({k: [k], title: title(x.h), say: say(x.h), turn: x.t.turn, by: x.h.by, face: x.h.face, h: x.h, span: {from: x.h.from, to: x.h.i}, at: {from: x.h.from, to: x.h.i}, i: x.h.i}); };
  var turn = function(k, x, title, say){ if(x) out.push({k: [k], title: title(x), say: say(x), turn: x.t.turn, by: x.s, face: x.hits.reduce(function(a, b){ return b.sent > a.sent ? b : a; }).face, span: null, at: {from: x.hits[0].from, to: x.hits[x.hits.length - 1].i}, i: x.hits[0].i, seat: x.s}); };
  var how = function(h){ var by = who(h.to), n = [h.blocked ? "blocked " + h.blocked : "", h.prevented ? "prevented " + h.prevented : ""].filter(Boolean); return n.length ? by + " " + list(n) + "." : h.to ? "Nothing stopped it." : who(0) + " stopped none of it."; };

  /* the last hit: the one that took the last life. Not after a concession, nor when a hero's own cards did it */
  var end = hits.filter(function(x){ return c.life[x.h.to] === 0 && x.h.hp !== 0 && (x.h.through || x.h.past); }).pop();   /* the blow that did it, not one that fell on a hero already at 0 (J391) */
  hit("The last hit", end, function(h){ return h.name + " for " + h.sent; }, function(h){ return who(h.to) + " had " + h.hp + " life left. " + how(h); });
  /* the last time the lead changed for good, when the winner had been well behind */
  var L = c.line, win = c.life[0] === c.life[1] ? null : c.life[0] > c.life[1] ? 0 : 1, back = 0, at = null;
  if(win != null){
    L.forEach(function(p){ var d = p.life[win] - p.life[1 - win]; back = Math.max(back, -d); if(d <= 0) at = null; else if(!at) at = p; });
    var by = at && back >= BEHIND && hits.filter(function(x){ return x.h.i === at.i; }).pop();
    if(by) hit("The lead changed", by, function(){ return who(win) + " went ahead"; }, function(h){ return h.name + " made it " + at.life[win] + " life to " + at.life[1 - win] + ". " + who(win) + " had been " + back + " behind."; });
  }
  /* the closest call: it would have ended the game, and did not. The least life left after it; yours first, theirs when you had none */
  [0, 1].some(function(s){
    var x = hits.filter(function(q){ return q.h.to === s && !q.h.ally && q.h.hp > 0 && all(q) >= q.h.hp && q.h.hp - q.h.through > 0 && !q.h.past; }).reduce(function(a, b){ return a && a.h.hp - a.h.through < b.h.hp - b.h.through ? a : b; }, null);
    hit("Closest call", x, function(h){ return who(s) + " stayed" + " alive on " + (h.hp - h.through); }, function(h){ return h.name + " came for " + h.sent + " against " + h.hp + " life. " + how(h); });
    return !!x;
  });
  hit("Biggest hit", clear(hits.filter(function(x){ return x.h.hp !== 0; }), function(x){ return x.h.through + x.h.past; }, 4), function(h){ return h.name + " for " + (h.through + h.past); }, function(h){ return who(h.to) + " went from " + h.hp + " life to " + Math.max(0, h.hp - h.through) + "." ; });
  turn("Biggest turn", clear(seats.filter(function(x){ return x.hits.length > 1; }), function(x){ return x.sent; }, 6), function(x){ return who(x.s) + " sent " + x.sent; }, function(x){
    var names = []; x.hits.forEach(function(h){ if(names.indexOf(h.name) < 0) names.push(h.name); }); if(names.length > 4) names = names.slice(0, 3).concat((names.length - 3) + " more");
    var n = x.t.seat[x.s].through + x.t.seat[x.s].past; return list(names) + ": " + (n === x.sent ? "all of it" : n || "none of it") + " got through."; });
  hit("Biggest block", clear(hits, stopped, 4), function(h){ return stopped({h: h}) + " stopped"; }, function(h){ return h.name + " came for " + h.sent + ". " + how(h); });
  turn("Most attacks", clear(seats, function(x){ return x.n; }, MANY), function(x){ return x.n + " attacks in one turn"; }, function(x){ var n = x.t.seat[x.s].through + x.t.seat[x.s].past; return who(x.s) + " sent " + x.sent + ", and " + (n || "none") + " got through."; });

  /* two picks on one moment are one card with both names */
  var kept = [];
  out.forEach(function(m){
    var same = kept.filter(function(q){ return m.h ? q.h === m.h : !q.h && q.turn === m.turn && q.seat === m.seat; })[0];
    if(same) same.k.push(m.k[0]); else if(kept.length < MOST) kept.push(m);
  });
  kept.sort(function(a, b){ return a.i - b.i; });
  return kept.map(function(m){ return {k: m.k, title: m.title, say: m.say, turn: m.turn, by: m.by, face: m.face, span: m.span, at: m.at}; });
}

/* J408: "for 9" stays together on a narrow phone; the words themselves are untouched (the link's sentence and the drills read them) */
function unwidowed(t){ var x = /^(.*) (for \d+)$/.exec(t); return x ? html`${x[1]} <span style="white-space:nowrap">${x[2]}</span>` : t; }
function List(p){
  var ms = P.useMemo(function(){ return momentsOf(p.c, p.foe, p.me); }, [p.c]), Face = root.DawnUILook.Face;
  if(!ms.length) return html`<p class="lk-p" data-b="look-nomoments">No moment of this game stood out from the rest.${p.onWatch ? " Replay has all of it." : ""}</p>`;
  return html`<div data-b="look-moments">${ms.map(function(m, i){ return html`<div class=${"lk-m " + (m.by ? "o" : "y")} data-b="look-moment" data-turn=${m.turn} key=${m.turn + m.k[0]}><${Face} c=${m.face} onRead=${p.onRead}/>
    <div><span class="k">${m.k.join(" · ")} <i>${"· Turn " + m.turn}</i></span><b>${unwidowed(m.title)}</b><p>${m.say}</p></div>
    ${p.onWatch ? html`<div class="lk-mb"><button class="lk-play" data-tap data-b="look-moment-watch" aria-label=${"Watch: " + m.title + ", turn " + m.turn} onClick=${function(){ p.onWatch(m.turn, p.c, m.span || {turn: true}); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5v15l12-7.5z" fill="currentColor"/></svg></button>${p.onSend ? html`<${root.DawnUISend.Button} b="look-moment-send" label=${"Send this moment: " + m.title} onClick=${function(){ p.onSend(m, i); }}/>` : null}</div>` : null}</div>`; })}</div>`;
}

return {momentsOf: momentsOf, List: List, clear: clear};
});
