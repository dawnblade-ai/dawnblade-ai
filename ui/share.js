/* ============================================================
   ui/share.js — DawnUIShare: A REPLAY AS A LINK (A6, v9.41; docs/AFTER-THE-GAME.md sections 6 and 7b). The whole game travels in the address, after the #:
   no server is ever sent it, nothing is stored anywhere, and it opens on a phone that has never seen Dawnblade.

   WHAT IS IN IT: the two heroes, the seed, who began, the sender's sideboard, every move, how it ended, and (for a highlight) which moment. No name, no
   date, no seconds. ONLY A GAME AGAINST THE COMPUTER: `written` takes named fields and nothing else, and refuses a two-phone game outright, whose record
   would carry a deck's secret order and the key a phone signs with (test/ui-share.test.js looks for them in the address).

   ONE STEP, THE SAME IN EVERY BROWSER: a phone's share sheet opens only straight from the tap, and the browsers' own compression answers later (and is not
   in every Safari). So the packing is here: `press` guesses each bit from what stood before it (seven readings of the past, mixed by how well each has
   done) and writes down only the surprise; `unpress` makes the same guesses. A game is about 420 characters, half of what deflate makes of it.
   WHOLE NUMBERS ONLY, so two browsers can never guess differently. THE TABLES HERE ARE THE FORMAT: change SQ, FIRST, SHAPES or a number in `guesser` and every
   link ever sent stops opening. A new format is a new digit after "#r=", beside this one (the drill holds a link of today's).

     link(rec, res, o, env)   the address; o: {steady, moment: {turn, span}}        read(hash) -> {rec, end, steady, at} (throws "damaged")
     opened(x, env)           read, dealt and counted -> {rec, res, old}: `old` when this version plays it out differently
     send(url, words)         the phone's share sheet, else a copy, else the address -> the sentence to show
     Page({look, pace, onExit, onClose})      what the link opens: who against whom, Watch it, Play it yourself, The numbers (Look back). Nothing is written
                                              on the visitor's phone: no record, no shelf, no saved game
   Loaded with Look back (ui/lazy.js, group "review"); ui/friend.js `replayIn` only asks whether an address carries one.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIShare = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var MARK = "#r=1", MOST = 12000, LONGEST = 400000, MOVES = 6000;
var ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/* ---- the packing ---- */
/* the odds (0..4095) of a leaning (-2047..2047), and back */
var SQ = [1, 2, 3, 6, 10, 16, 27, 45, 73, 120, 194, 310, 488, 747, 1101, 1546, 2047, 2549, 2994, 3348, 3607, 3785, 3901, 3975, 4022, 4050, 4068, 4079, 4085, 4089, 4092, 4093, 4094];
function squash(d){ if(d > 2047) return 4095; if(d < -2047) return 1; var w = d & 127, i = (d >> 7) + 16; return (SQ[i] * (128 - w) + SQ[i + 1] * w + 64) >> 7; }
var LEAN = (function(){ var t = new Int16Array(4096), at = 0; for(var d = -2047; d <= 2047; d++){ var v = squash(d); for(; at <= v; at++) t[at] = d; } while(at < 4096) t[at++] = 2047; return t; })();
/* what every game is read after: a piece of a real one, so the first moves are no surprise either */
var FIRST = '["dorinthea","gravy","570081307",0,1,null,0,[0,14,12,0],0,[],[[18,48],[0],[1],[12,1,"hand"],[0],[1],[18,49],[6,3],[4],[0],[1],[0],[1],[0],[9,103],[0],[9,106],[0],[9,57],[0],[1],[12,4,"hand"],[26,0],[16],[20,0],[16],[0],[1],[0],[1],[26,"decline"],[16],[0],[1],[18,49],[0],[1],[0],[1],[0],[1],[0],[1],[26,"decline"],[16],[0],[1],[0],[1],[2],[1],[14,5],[19,105],[7,59],[5],[1],[0],[13,58,"hand"],[1],[0],[29,58,"hero"],[1],[0],[1],[0],[1],[8,6],[1],[0],[1],[0],[1],[0],[11,56,"hand","hero"],[1],[0],[19,104],[1],[0],[3],[0],[15,60],[12,8,"hand"],[0],[1],[18,49],[6,7],[4],[0],[1],[0],[1],[0],[9,61],[0],[9,63],[0],[1],[0],[1],[26,"pay"],[16],[0],[1],[18,49],[6,2],[4],[0],[1],[0],[1],[0],[1],[0],[1],[0],[1],[0],[1],[2],[1],[24,[7,2]],[29,58,"hero"],[7,64],[5],[1],[0],[1],[0],[1],[8,10],[1],[0],[1],[0],[1],[0],[29,56,"hero"],[1],[0],[1],[0],[1],[8,50],[1],[8,51],[1],[8,11],[1],[0],[1],[0],[1],[0],[19';
function mix(a, b){ return Math.imul(a ^ (b * 0x9E3779B1 | 0), 0x2545F491) ^ (a >>> 13) | 0; }
function guesser(){
  var N = 7, odds = [], seen = [], past = [], slot = [], lean = [], trust = [], b = [0, 0, 0, 0, 0, 0], part = 1, move = 0, field = 0, word = 0, set = 0, guess = 2048, i;
  for(i = 0; i < N; i++){ odds.push(new Uint16Array(65536).fill(32768)); seen.push(new Uint8Array(65536)); }
  for(i = 0; i <= N; i++) trust.push(new Array(2 * N).fill(14000));
  function readings(){   /* nothing; the last 1, 2, 3, 4 and 6 characters; and this move's kind with which of its values comes now */
    past[0] = 0; past[1] = b[0] + 1; past[2] = mix(past[1], b[1]); past[3] = mix(past[2], b[2]); past[4] = mix(past[3], b[3]); past[5] = mix(mix(past[4], b[4]), b[5]);
    past[6] = mix(mix(move, field), mix(b[0], b[0] === 44 || b[0] === 91 ? 0 : b[1]));
  }
  var me = {
    odds: function(){
      var sum = 0; set = 0;
      for(var i = 0; i < N; i++){ var k = slot[i] = mix(past[i] + i * 77777, part) >>> 16, n = seen[i][k], s = n ? LEAN[odds[i][k] >> 4] : 0; if(n) set++; lean[2 * i] = s; lean[2 * i + 1] = n > 3 ? s : 0; }
      for(i = 0; i < 2 * N; i++) sum += trust[set][i] * lean[i];
      guess = Math.max(1, Math.min(4094, squash(Math.floor(sum / 65536)))); return guess;
    },
    was: function(bit){
      var off = ((bit << 12) - guess) * 20, w = trust[set], i;
      for(i = 0; i < 2 * N; i++) w[i] += Math.floor((lean[i] * off + 32768) / 65536);
      for(i = 0; i < N; i++){ var k = slot[i], n = seen[i][k], p = odds[i][k]; p += bit ? Math.floor((65535 - p) * 5 / (5 * n + 8)) : -Math.floor(p * 5 / (5 * n + 8)); odds[i][k] = Math.max(32, Math.min(65503, p)); if(n < 60) seen[i][k] = n + 1; }
      part = part * 2 + bit; if(part < 256) return;
      var c = part & 255; part = 1; b.pop(); b.unshift(c);
      if(c === 91){ field = 0; word = 0; } else if(c === 44 || c === 93){ if(!field && word) move = word; field++; } else if(!field) word = mix(word, c);
      readings();
    }
  };
  readings();
  for(i = 0; i < FIRST.length * 8; i++) me.was((me.odds(), FIRST.charCodeAt(i >> 3) >> 7 - i % 8 & 1));
  return me;
}
/* both walk one road between lo and hi, and narrow it by each guess; what lo and hi agree on is written, six bits a letter */
function press(s){
  var g = guesser(), lo = 0, hi = 0x3FFFFFFF, out = ""; s += "\0";
  for(var i = 0; i < s.length * 8; i++){
    var bit = s.charCodeAt(i >> 3) >> 7 - i % 8 & 1, mid = lo + Math.floor((hi - lo) * g.odds() / 4096); if(bit) hi = mid; else lo = mid + 1; g.was(bit);
    while(lo >>> 24 === hi >>> 24){ out += ABC[hi >>> 24]; lo = (lo & 0xFFFFFF) * 64; hi = (hi & 0xFFFFFF) * 64 + 63; }
  }
  return out + ABC[hi >>> 24];
}
function unpress(t){
  var g = guesser(), lo = 0, hi = 0x3FFFFFFF, x = 0, p = 0, out = "", c = 1, next = function(){ var k = p < t.length ? ABC.indexOf(t[p]) : 0; p++; return Math.max(0, k); };
  for(var i = 0; i < 5; i++) x = x * 64 + next();
  while(out.length < LONGEST && p < t.length + 12){
    var mid = lo + Math.floor((hi - lo) * g.odds() / 4096), bit = x <= mid ? 1 : 0; if(bit) hi = mid; else lo = mid + 1; g.was(bit); c = c * 2 + bit;
    while(lo >>> 24 === hi >>> 24){ lo = (lo & 0xFFFFFF) * 64; hi = (hi & 0xFFFFFF) * 64 + 63; x = (x & 0xFFFFFF) * 64 + next(); }
    if(c > 255){ if(c === 256) return out; out += String.fromCharCode(c & 255); c = 1; }
  }
  throw damaged();
}
/* two letters that say whether the rest arrived whole */
function stamp(t){ var h = 7; for(var i = 0; i < t.length; i++) h = mix(h, t.charCodeAt(i)); h ^= h >>> 15; return ABC[h & 63] + ABC[h >>> 6 & 63]; }
function damaged(){ return Object.assign(new Error("damaged"), {why: "damaged"}); }

/* ---- the game, as text ---- */
/* the moves there are, each with the order of its values; a move is [its number * 2 + the seat, its values]. One that is not here is spelled out in the link */
var SHAPES = ["pass", "endTurn", "payConfirm", "paySel uid", "defend uid", "play uid from target", "play uid from", "arsenal uid", "promptConfirm", "activate uid", "promptSel i", "activate from uid",
  "pitchOrder uids", "promptChoose choice", "activate uid target", "fuse uid", "soulcost uid", "boost yes", "charge uid", "abtarget uid", "discost uid", "split half", "bancost uid", "xval x", "usurp uid", "payCancel", "play uid", "concede"];
function endOf(c){ var w = c.over && c.over.winner; return [w === 0 || w === 1 ? w : -1, c.turn, c.life[0], c.life[1]]; }
function written(rec, end, steady, at){
  if(!rec || !Array.isArray(rec.actions) || rec.deckSeed || rec.seat != null || rec.lean || rec.net) throw new Error("only a game against the computer can be sent");
  var more = [], moves = rec.actions.map(function(x){
    var ks = Object.keys(x.a).filter(function(k){ return k !== "t"; }), name = [x.a.t].concat(ks).join(" "), i = SHAPES.indexOf(name);
    if(i < 0){ i = more.indexOf(name); if(i < 0) i = more.push(name) - 1; i += SHAPES.length; }
    return [i * 2 + (x.s ? 1 : 0)].concat(ks.map(function(k){ return x.a[k]; }));
  });
  return JSON.stringify([rec.hero, rec.foe, String(rec.seed), rec.first === 1 ? 1 : 0, rec.askPitch ? 1 : 0, rec.board || null, steady ? 1 : 0, end, at || 0, more, moves])
    .replace(/[^ -~]/g, function(c){ return "\\u" + ("000" + c.charCodeAt(0).toString(16)).slice(-4); });
}
function whole(n, top){ return typeof n === "number" && n % 1 === 0 && n >= -1 && n <= top; }
/* A STRANGER WROTE THIS: every part is looked at before the rules see it */
function understood(text){
  var o; try { o = JSON.parse(text); } catch(e){ throw damaged(); }
  var word = function(w, re){ return typeof w === "string" && re.test(w); }, ok = Array.isArray(o) && o.length === 11 && word(o[0], /^[a-z]{2,20}$/) && word(o[1], /^[a-z]{2,20}$/) && word(o[2], /^[ -~]{1,60}$/)
    && (o[5] === null || typeof o[5] === "object" && Array.isArray(o[5].gearIdx)) && Array.isArray(o[7]) && o[7].length === 4 && o[7].every(function(n){ return whole(n, 99999); })
    && (o[8] === 0 || Array.isArray(o[8]) && o[8].length === 3 && o[8].every(function(n){ return whole(n, 99999); })) && Array.isArray(o[9]) && o[9].every(function(w){ return word(w, /^[a-zA-Z]{1,24}( [a-zA-Z]{1,24}){0,8}$/); }) && Array.isArray(o[10]) && o[10].length <= MOVES;
  if(!ok) throw damaged();
  var names = SHAPES.concat(o[9]).map(function(w){ return w.split(" "); });
  return {rec: {hero: o[0], foe: o[1], seed: o[2], first: o[3] ? 1 : 0, askPitch: !!o[4], board: o[5], actions: o[10].map(function(m){
      var sh = Array.isArray(m) && names[m[0] >> 1], a; if(!sh || m.length !== sh.length) throw damaged();
      a = {t: sh[0]}; sh.slice(1).forEach(function(k, i){ a[k] = m[i + 1]; }); return {s: m[0] & 1, a: a}; })},
    end: o[7], steady: !!o[6], at: o[8] ? {turn: o[8][0], span: o[8][1] < 0 ? null : {from: o[8][1], to: o[8][2]}} : null};
}
function link(rec, res, o, env){
  o = o || {}; var m = o.moment, t = press(written(rec, endOf(res), o.steady, m ? [m.turn, m.span ? m.span.from : -1, m.span ? m.span.to : -1] : null));
  return root.DawnUIFlow.pageAddress(env || root) + MARK + stamp(t) + t;
}
function read(hash){
  var t = String(hash || ""); if(t.indexOf(MARK) !== 0 || t.length > MOST) throw damaged();
  t = t.slice(MARK.length).replace(/[^A-Za-z0-9_-]+$/, ""); if(stamp(t.slice(2)) !== t.slice(0, 2)) throw damaged();   /* a full stop the sentence around it left behind */
  return understood(unpress(t.slice(2)));
}
function opened(x, env){
  env = env || root; var res = null;
  try { res = (env.DawnUITally || root.DawnUITally).count(x.rec, env); } catch(e){}
  return {rec: x.rec, res: res, old: !res || endOf(res).join() !== x.end.join()};
}

/* ---- the words ---- */
function heroOf(k){ var K = root.DawnUIFlow, h = K.catalog.byKey(k); return h ? K.firstName(h.n) : null; }
function turnsOf(n){ return n + (n === 1 ? " turn" : " turns"); }
function endWords(end, me, foe){ var w = end[0]; return (w < 0 ? "A draw" : (w ? foe : me) + " won") + " on turn " + end[1] + ", " + (w < 0 ? end[2] + " life to " + end[3] : w ? end[3] + " life to " + end[2] : end[2] + " life to " + end[3]); }
/* what goes beside the address in the message */
function words(me, foe, turn, m){ return (m ? m.title + ". " : "") + me + " against " + foe + ", " + (m ? "turn " + m.turn : turnsOf(turn)) + ". Watch it in Dawnblade."; }
function send(url, text){
  return root.DawnUIFlow.share(root, url, text).then(function(r){ return r === "closed" ? "" : r === "shared" ? "Sent." : r === "copied" ? "Link copied. Paste it to anyone: it opens this game." : url; });
}

/* ---- what the link opens ---- */
var P = root.htmPreact || {}, html = P.html;
function Page(p){
  var st = P.useState(p.look.res ? p.look : null), x = st[0], set = st[1], ft = P.useState(p.look.front !== false), front = ft[0], setFront = ft[1], K = root.DawnUIFlow, AG = root.DawnUIAgain;
  /* the page is drawn first, then the game is opened (a tenth of a second on a phone) */
  P.useEffect(function(){
    if(x) return;
    var t = setTimeout(function(){
      var g; try { g = read(p.look.link); } catch(e){ return set({bad: "damaged"}); }
      if(!heroOf(g.rec.hero) || !heroOf(g.rec.foe)) return set({bad: "newer"});
      var o = opened(g, root); set(o.old ? {bad: "old", end: g.end, rec: g.rec} : {link: p.look.link, rec: o.rec, res: o.res, steady: g.steady, at: null, moment: g.at, foe: heroOf(g.rec.foe), tries: {}});
    }, 30);
    return function(){ clearTimeout(t); };
  }, []);
  var bare = function(b){ return html`<div class="scr" data-b="share"><${K.Sprite}/><div class="frame">${b}</div></div>`; }, home = html`<button class="btn" data-tap data-b="share-home" onClick=${p.onClose}>Play Dawnblade</button>`;
  if(!x) return bare(html`<p class="lk-p" role="status" style="padding:24px 16px">Opening the game…</p>`);
  if(x.bad) return bare(html`<div class="failbox" data-b="share-bad" data-why=${x.bad}><b>${x.bad === "damaged" ? "This link is damaged." : "This game cannot be shown here."}</b><p>${x.bad === "damaged" ? "Part of it is missing. Ask for it again, and open it from the message itself."
    : x.bad === "newer" ? "It was played on a newer Dawnblade. Close this page and open the link again." : "It was played on another version of Dawnblade, where a card worked differently. " + endWords(x.end, heroOf(x.rec.hero), heroOf(x.rec.foe)) + "."}</p>${home}</div>`);
  var me = heroOf(x.rec.hero), foe = x.foe, c = x.res, doors = AG.doors(p.onExit, p.pace), from = function(f){ return Object.assign({}, x, {front: f}); };
  if(!front) return html`<div class="scr" data-b="share"><${K.Sprite}/><div class="frame"><${root.DawnUILook.Sheet} rec=${x.rec} foe=${foe} res=${c} at=${x.at} turn=${x.turn} tab=${x.tab} tries=${x.tries} steady=${x.steady} chair=${me} closeLabel="Back" onClose=${function(){ setFront(true); }}
    onTry=${function(d){ doors.again(from(false), d); }} onWatch=${function(t, _, span){ doors.watch(from(false), t, span); }}/></div></div>`;
  var a = x.moment, m = a && (root.DawnUIMoments.momentsOf(c, foe, me).filter(function(q){ return q.turn === a.turn && (q.span ? !!a.span && q.span.to === a.span.to : !a.span); })[0] || {title: "Turn " + a.turn, say: "", turn: a.turn, face: null});
  /* the choice to sit down at: the first of the turn the moment is in (or the last one before it), else the game's first */
  var at = c.turns.filter(function(t){ return t.at; }), d = (a && at.filter(function(t){ return t.turn <= a.turn; }).pop() || at[0] || {}).at, art = function(k){ var u = K.catalog.art(k); return u ? "--art:url(" + u + ");--big:url(" + String(u).replace("/media/cards/normal/", "/media/cards/large/") + ")" : ""; };
  return html`<div class="scr f4 gst" data-b="share"><${K.Sprite}/>
    <div class="bg" aria-hidden="true"><div class="half o hero" style=${art(x.rec.foe)}></div><div class="half y hero" style=${art(x.rec.hero)}></div><div class="tint o"></div><div class="tint y"></div></div>
    <div class="frame"><div class="gst-o"><span class="lab">The computer</span><b>${foe}</b></div>
      <div class="gst-ft"><span class="lab">A game somebody sent you</span><h1>${me}</h1><p data-b="share-line">Against ${foe}. ${endWords(x.rec && endOf(c), me, foe)}.</p>
        ${m ? html`<div class="gst-m" data-b="share-moment">${m.face ? html`<span class="pc" style=${m.face.img ? "background-image:url(" + m.face.img + ")" : ""}></span>` : null}<div><b>${m.title}</b><small>${m.say ? "Turn " + m.turn + ". " + m.say : "One turn of the game"}</small></div></div>` : null}
        <button class="btn" data-tap data-b="share-watch" onClick=${function(){ if(a) doors.watch(from(true), a.turn, a.span || {turn: true}); else doors.watch(from(true), null); }}>${m ? "Watch this moment" : "Watch it"}</button>
        <div class="row">${d ? html`<button class="btn sec" data-tap data-b="share-try" onClick=${function(){ doors.again(from(true), d); }}>Play it yourself</button>` : null}<button class="btn sec" data-tap data-b="share-look" onClick=${function(){ setFront(false); }}>The numbers</button></div>
        <p class="gst-why">${d ? "Play it yourself: turn " + d.turn + ", in " + me + "\u2019s chair, with the same cards." : ""}</p>
        <button class="gst-home" data-tap data-b="share-home" onClick=${p.onClose}>Play Dawnblade</button></div></div></div>`;
}

return {MARK: MARK, SHAPES: SHAPES, press: press, unpress: unpress, stamp: stamp, written: written, understood: understood, endOf: endOf, link: link, read: read, opened: opened, heroOf: heroOf, endWords: endWords, words: words, send: send, Page: Page};
});
