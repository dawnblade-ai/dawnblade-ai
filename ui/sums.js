/* ============================================================
   ui/sums.js — DawnUISums: YOUR NUMBERS OVER MANY GAMES (A5, v9.37; docs/AFTER-THE-GAME.md section 7b). What each of your cards came to over every game
   against the computer that this phone remembers, by hero and by matchup, both sides. Opened from a hero's page in the Circuit and from the sideboard.
   FACTS, NEVER VERDICTS (RULING, user, 2026-12-26): no grade, no "cut this card". Every number says how many games it stands on.

   ONE SMALL SUM A GAME, never a running total: a game summed twice is one key written twice, a backup brings games and not a second count of them, and a
   number can always be asked again for one matchup. A whole game kept by ui/shelf.js is about 11 KB and there are 30; its sum is about 2 KB and there are 200.
     keep(id, rec, count, env)      the sum of one finished game (`count` = ui/tally.js's). `id` is the game's own in the Circuit's store: seed.hero.foe.when
     adopt(env)                     the games on the shelf from before v9.37 get theirs from the numbers kept with them; those never knew who gave a bonus
     games(hero, foe | null, env)   every sum, oldest first · gather(list) -> {n, known, won, lost, drawn, seats: [totals, totals], cards: [rows, rows]}
     fill(store, env)               the record with the numbers of the games from before v9.92 written in (ui/circuit.js `number`, `owed`), or null
     Page({hero, foe, onClose})     the page
   A card's row holds ui/tally.js's fields added up, `in` (the games it did something in) and `uses`. `known` = the games that know who gave each bonus: in
   the others a gift has no number, and none is not 0.
   Loaded with Look back (ui/lazy.js, group "review"); ui/circuit-view.js `numbers` says how many games there are without it, from the keys alone.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUISums = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var KEY = "dawnblade.sum.", MOST = 200, V = 1;
var TOT = ["sent", "through", "blocked", "prevented", "gained", "own", "used", "turns", "attacks", "gave", "took"];
var ROW = ["sent", "through", "extra", "blocked", "prevented", "gained", "attacks", "hits", "played", "blocks", "pitched", "spent", "lost", "gave", "took", "got"];
function box(env){ try { return (env || root).localStorage || null; } catch(e){ return null; } }
function LK(){ return root.DawnUILook; }

/* ---- the store ---- */
function when(id){ return parseInt(String(id).split(".").pop(), 36) || 0; }
/* the id's last three parts are the heroes and the time; a seed may hold a dot of its own */
function whose(id){ var p = String(id).split("."); return p.length < 4 ? null : {hero: p[p.length - 3], foe: p[p.length - 2]}; }
function ids(env){
  var s = box(env), out = [];
  try { for(var i = 0; s && i < s.length; i++){ var k = s.key(i); if(k && k.indexOf(KEY) === 0) out.push(k.slice(KEY.length)); } } catch(e){}
  return out.sort(function(a, b){ return when(a) - when(b); });
}
/* a row is its name, its pitch and its numbers, without the noughts at the end */
function packRow(r){ var v = ROW.map(function(k){ return r[k] | 0; }); while(v.length && !v[v.length - 1]) v.pop(); return [r.name, r.face ? r.face.pitch | 0 : 0].concat(v); }
function did(r){ return ROW.some(function(k){ return k !== "lost" && r[k]; }); }
function sumOf(rec, c){
  var w = c.over && c.over.winner != null ? c.over.winner : null, known = c.seats[0].gave != null && !(c.unnamed && (c.unnamed[0] || c.unnamed[1]));
  return {v: V, h: rec.hero, f: rec.foe, w: w, p: rec.first | 0, t: c.turn, k: known ? 1 : 0,
    s: c.seats.map(function(s){ return [TOT.map(function(k){ return s[k] | 0; }), Object.keys(s.rows).map(function(k){ return s.rows[k]; }).filter(did).map(packRow)]; })};
}
function putSum(id, o, env){
  var s = box(env), all = ids(env).filter(function(x){ return x !== String(id); }), text = JSON.stringify(o); if(!s) return false;
  while(all.length >= MOST) s.removeItem(KEY + all.shift());
  for(;;){ try { s.setItem(KEY + id, text); return true; } catch(e){ if(!all.length) return false; s.removeItem(KEY + all.shift()); } }
}
function keep(id, rec, c, env){ return putSum(id, sumOf(rec, c), env || root); }
function adopt(env){
  env = env || root; var s = box(env), SH = env.DawnUIShelf || root.DawnUIShelf, n = 0; if(!s || !SH) return 0;
  SH.ids(env).forEach(function(id){
    try {
      if(s.getItem(KEY + id)) return;
      var o = JSON.parse(s.getItem(SH.KEY + id)), c = SH.openCount(o.c, function(name, pitch){ return {name: name, pitch: pitch, img: null}; });
      if(putSum(id, sumOf(o.r, c), env)) n++;
    } catch(e){}   /* one that cannot be read is left out; the shelf says so itself */
  });
  return n;
}
function open_(id, env){
  try {
    var o = JSON.parse(box(env).getItem(KEY + id)); if(!o || o.v !== V || !Array.isArray(o.s) || o.s.length !== 2) return null;
    return {id: id, hero: o.h, foe: o.f, winner: o.w, first: o.p, turn: o.t, known: !!o.k, seats: o.s.map(function(x){
      var t = {}; TOT.forEach(function(k, i){ t[k] = x[0][i] | 0; });
      t.rows = x[1].map(function(v){ var r = {name: String(v[0]), pitch: v[1] | 0}; ROW.forEach(function(k, i){ r[k] = v[i + 2] | 0; }); return r; }); return t; })};
  } catch(e){ return null; }
}
function games(hero, foe, env){
  return ids(env).filter(function(id){ var w = whose(id); return w && w.hero === hero && (!foe || w.foe === foe); }).map(function(id){ return open_(id, env); }).filter(Boolean);
}
/* every hero this one has met, the most often first: [{foe, n}] */
function foes(hero, env){
  var by = {}; ids(env).forEach(function(id){ var w = whose(id); if(w && w.hero === hero) by[w.foe] = (by[w.foe] || 0) + 1; });
  return Object.keys(by).map(function(k){ return {foe: k, n: by[k]}; }).sort(function(a, b){ return b.n - a.n || (a.foe < b.foe ? -1 : 1); });
}

/* ---- the record's own numbers, for the games from before v9.92 (ui/circuit.js `lifetime`). A game still on the shelf has all of them, one with a sum alone
   has damage dealt and blocked and no biggest hit; the rest have none, and the page says how many games it counted ---- */
function numOf(id, env){
  var s = box(env), SH = (env || root).DawnUIShelf || root.DawnUIShelf, TL = (env || root).DawnUITally || root.DawnUITally, o = null;
  try { o = s.getItem(SH.KEY + id); if(o) return TL.brief(SH.openCount(JSON.parse(o).c, function(name, pitch){ return {name: name, pitch: pitch, img: null}; })); } catch(e){}
  o = open_(id, env); return o ? {d: o.seats[0].through, b: o.seats[0].blocked, h: 0, by: null} : null;
}
function fill(store, env){
  var C = (env || root).DawnUICircuit || root.DawnUICircuit, out = null;
  C.owed(store, env).forEach(function(id){ var x = C.number(out || store, id, numOf(id, env)); if(x) out = x; });
  return out;
}

/* ---- the sum of sums ---- */
function gather(list){
  var o = {n: list.length, known: 0, won: 0, lost: 0, drawn: 0, seats: [{}, {}], cards: [[], []]}, by = [{}, {}];
  o.seats.forEach(function(s){ TOT.forEach(function(k){ s[k] = 0; }); });
  list.forEach(function(g){
    if(g.known) o.known++;
    o[g.winner === 0 ? "won" : g.winner === 1 ? "lost" : "drawn"]++;
    g.seats.forEach(function(s, i){
      TOT.forEach(function(k){ o.seats[i][k] += s[k]; });
      s.rows.forEach(function(r){
        var R = by[i][r.name]; if(!R){ R = by[i][r.name] = {name: r.name, pitch: r.pitch, "in": 0, known: 0}; ROW.forEach(function(k){ R[k] = 0; }); o.cards[i].push(R); }
        R["in"]++; if(g.known) R.known++;
        ROW.forEach(function(k){ if(g.known || k !== "gave" && k !== "took" && k !== "got") R[k] += r[k]; });
      });
    });
  });
  o.cards.forEach(function(rs){ rs.forEach(function(r){ r.uses = r.played + r.blocks + r.pitched + r.spent || r.attacks || r.hits; if(!r.known) r.got = r.gave = r.took = null; }); });
  return o;
}
function total(r){ return r.sent + r.blocked + r.prevented + r.gained; }
/* {own: what the card itself came to, lent: what it did through others}, for each game played or for each time it was used; null = no number to give */
function value(r, o, by){
  var n = by === "use" ? r.uses : o.n, g = by === "use" ? r.uses : o.known;
  return {own: n && (total(r) || r.attacks || r.blocks) ? total(r) / n : null, lent: g && (r.gave || r.took) ? (r.gave + r.took) / g : null};
}
function ranked(rows, o, by){
  var at = function(r){ var v = value(r, o, by); return (v.own || 0) + (v.lent || 0); };
  return rows.slice().sort(function(a, b){ return at(b) - at(a) || b["in"] - a["in"] || (a.name < b.name ? -1 : 1); });
}

/* ---- words ---- */
function many(n, w){ return n + " " + w + (n === 1 ? "" : "s"); }
function headWords(o){
  if(!o.n) return "No games yet.";
  return many(o.n, "game") + ": " + [o.won + " won", o.lost + " lost"].concat(o.drawn ? [o.drawn + " drawn"] : []).join(", ") + ".";
}
function cardWords(r, o, thief){
  var w = LK().rowWords(r, thief); w = w.charAt(0).toLowerCase() + w.slice(1);
  return "In " + r["in"] + " of " + many(o.n, "game") + ": " + w;
}
function noteWords(o){
  var s = "Games against the computer on this phone, the last " + MOST + ". An attack is counted with every bonus it had; what a card gave to others, or took off an attack, stands beside it in gold.";
  if(o.known < o.n) s += o.known ? " Only " + o.known + " of these " + o.n + " games can say which card gave a bonus." : " " + (o.n === 1 ? "This game was" : "These games were") + " kept before Dawnblade could say which card gave a bonus.";
  return s;
}

/* ---- the page ---- */
var P = root.htmPreact || {}, html = P.html;
function picture(){
  var F = root.DawnUIFlow, C = root.DawnCards, db = null, by = {};
  try { db = F && F.catalog && F.catalog.db ? F.catalog.db() : null; } catch(e){}
  return function(r){
    var k = r.name + "|" + r.pitch, c;
    if(!by[k]){ try { c = db && C.resolveEntry(db, {name: r.name, p: r.pitch, code: null, q: 1}); } catch(e){ c = null; } by[k] = {name: r.name, pitch: r.pitch, img: c && c.resolved && c.img || null, hz: !!(c && c.hz)}; }
    return by[k];
  };
}
var ROWS = {through: 1, sent: 1, blocked: 1, worth: 1};
function nameOf(k){ var h = (root.HEROES || []).filter(function(x){ return x.k === k; })[0]; return h ? String(h.n).split(",")[0] : k; }
function Page(p){
  var st = P.useState(null), all = st[0], setAll = st[1], fo = P.useState(p.foe || null), foe = fo[0], setFoe = fo[1], wh = P.useState(0), who = wh[0], setWho = wh[1];
  var b0 = P.useState("game"), by = b0[0], setBy = b0[1], op = P.useState(null), open = op[0], setOpen = op[1], rd = P.useState(null), read = rd[0], setRead = rd[1];
  var body = P.useRef(null), esc = P.useRef(null), pic = P.useMemo(picture, []), L = LK();
  /* the page is drawn first, then the games are read */
  P.useEffect(function(){ var t = setTimeout(function(){ try { adopt(root); } catch(e){} setAll({foes: foes(p.hero, root), of: games(p.hero, null, root)}); }, 30); return function(){ clearTimeout(t); }; }, []);
  esc.current = function(){ if(read) setRead(null); else p.onClose(); };
  P.useEffect(function(){
    var k = function(e){ if(e.key !== "Escape") return; e.preventDefault(); e.stopImmediatePropagation(); esc.current(); };
    root.addEventListener("keydown", k, true); return function(){ root.removeEventListener("keydown", k, true); };
  }, []);
  var o = P.useMemo(function(){ return all ? gather(all.of.filter(function(g){ return !foe || g.foe === foe; })) : null; }, [all, foe]);
  var them = foe ? nameOf(foe) : "Them", rows = o ? ranked(o.cards[who], o, by) : [], top = 0;
  rows.forEach(function(r){ var v = value(r, o, by); top = Math.max(top, (v.own || 0) + (v.lent || 0)); }); top = top || 1;
  var one = function(x){ return x == null ? "–" : (Math.round(x * 10) / 10).toFixed(1); };
  var chip = function(k, label, n){ return html`<button class=${foe === k ? "on" : ""} data-tap data-b=${"sums-foe-" + (k || "all")} aria-pressed=${foe === k} onClick=${function(){ setFoe(k); setOpen(null); }}>${label} <i>${n}</i></button>`; };
  var seg = function(on, tag, label, go){ return html`<button class=${on ? "on" : ""} data-tap data-b=${tag} aria-pressed=${on} onClick=${go}>${label}</button>`; };
  var here = all ? all.foes : [], lost = foe && !here.some(function(x){ return x.foe === foe; });
  return html`<div class="lk" data-b="sums" role="dialog" aria-modal="true" aria-label="Your numbers">
    <div class="lk-top"><h2>Your numbers</h2><p data-b="sums-line">As ${nameOf(p.hero)}${foe ? " against " + nameOf(foe) : ""}.${o ? " " + headWords(o) : ""}</p></div>
    <div class="lk-bd" data-b="sums-body" ref=${body}>${!all ? null : html`
      ${here.length ? html`<div class="lk-foes" data-b="sums-foes">${chip(null, "All", all.of.length)}${lost ? chip(foe, nameOf(foe), 0) : null}${here.map(function(x){ return chip(x.foe, nameOf(x.foe), x.n); })}</div>` : null}
      ${!o.n ? html`<p class="lk-p" data-b="sums-none">${foe && all.of.length ? "You have not finished a game in this matchup since this phone began to count." : "Finish a game as " + nameOf(p.hero) + " and its numbers stand here."}</p>` : html`
      <div class="lk-card lk-tab" data-b="sums-stats"><div class="lk-hd" aria-hidden="true"><span></span><b><i class="y"></i>You</b><b><i class="o"></i><u>${them}</u></b></div>
        ${L.STATS.filter(function(r){ return ROWS[r.k]; }).map(function(r){
          /* the game's total of one game is a number a game over many */
          var a = o.seats.map(function(s){ return r.k === "blocked" ? one(s.blocked / o.n) : r.num(s); }), on = open === r.k, label = r.k === "blocked" ? "Blocked a game" : r.label;
          return html`<button class="lk-row" data-tap data-b=${"sums-" + r.k} aria-expanded=${on} aria-label=${label + ": you " + a[0] + ", " + them + " " + a[1]} onClick=${function(){ setOpen(on ? null : r.k); }}><span>${label}<small>${r.small}</small></span><b>${a[0]}</b><b>${a[1]}</b></button>${on ? html`<p class="lk-say">${r.say(foe ? nameOf(foe) : "the other side")}</p>` : null}`; })}</div>
      <div class="lk-seg">${seg(who === 0, "sums-who-0", "Your cards", function(){ setWho(0); })}${seg(who === 1, "sums-who-1", foe ? them + "'s cards" : "Their cards", function(){ setWho(1); })}</div>
      <p class="lk-p" data-b="sums-by">${by === "game" ? "What a card came to, shared over all " + many(o.n, "game") + (who ? "." : ", whether you drew it or not.") : "What a card came to each time it was played, blocked with, pitched or spent. A weapon's use is a swing."}</p>
      <div data-b="sums-cards">${rows.map(function(r){ var v = value(r, o, by), n = by === "use" ? r.uses : o.n, bar = function(x, cls){ return x ? html`<i class=${cls} style=${"width:" + 100 * x / top + "%"}></i>` : null; };
        return html`<div class="lk-c" data-b="sums-card" key=${r.name}><${L.Face} c=${pic(r)} onRead=${setRead}/><div><b>${r.name}</b><small>${cardWords(r, o, who ? "you" : foe ? them : "them")}</small>
          <div class="lk-bar" aria-hidden="true">${n ? [bar(r.sent / n, who ? "o" : "y"), bar((r.blocked + r.prevented) / n, "blk"), bar(r.gained / n, "heal")] : null}${bar(v.lent, "lent")}</div></div><span class="val">${v.own == null && v.lent != null ? null : one(v.own)}${v.lent == null ? null : html`<small>+${one(v.lent)}</small>`}</span></div>`; })}</div>
      <p class="lk-p" data-b="sums-note">${noteWords(o)}</p>`}`}</div>
    <div class="lk-tabs"><button class="bk" data-tap data-b="sums-close" aria-label="Back" onClick=${p.onClose}>‹</button>${o && o.n ? [seg(by === "game", "sums-by-game", "Cards a game", function(){ setBy("game"); }), seg(by === "use", "sums-by-use", "Cards a use", function(){ setBy("use"); })] : null}</div>
  </div><${root.DawnUIAgain.Read} c=${read} onClose=${function(){ setRead(null); }}/>`;
}

return {KEY: KEY, MOST: MOST, TOT: TOT, ROW: ROW, sumOf: sumOf, keep: keep, adopt: adopt, ids: ids, whose: whose, games: games, foes: foes, gather: gather, fill: fill, total: total, value: value, ranked: ranked, headWords: headWords, cardWords: cardWords, noteWords: noteWords, Page: Page};
});
