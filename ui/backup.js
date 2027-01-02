/* ============================================================
   ui/backup.js — DawnUIBackup: the player's one save file (Alpha M7b, docs/ALPHA.md §3; the whole save, v9.16).

     `exportText(rec, circuit, kept)` -> one JSON file: the identity, the campaign record (ui/circuit.js's store) and, since
     v9.16 (user, 2026-12-24: "single player progress included in save state"), everything else a player builds alone:
     `kept` = {storage key: its text} for the keys KEEPS lists, and no other. `importText(text)` reads one back, or says why
     not (a file from before v9.16 has no `kept` and still restores); `restore(...)` applies it.
     KEEPS IS AN ALLOW-LIST, read both ways: a server seat (dawnblade.srv.*), a sign-in, the ladder's cache or this
     phone's own full-screen switch never enters the file, and a file that names one has it ignored.
     ON RESTORE the file's sideboards and settings win; the record is merged; two notes on one matchup are joined when they
     fit; what is finished (a tutorial, a tip) stays finished; a game already in progress HERE is never replaced, and a
     game the record says was played out since the backup is not brought back.
   API: exportText(rec, circuit?, kept?) ·
        importText(text) -> {ok:true, rec, circuit|null, kept} | {ok:false, why} · restore(storage, parsed, Circuit?) -> rec, and
          parsed.left = what had no room here ·
        kept(storage) -> {key: text} · contents(circuit, kept) -> "your record, 3 sideboards and your settings"
        merge(Circuit, a, b, heroes?) -> one store holding both records, each game once (the device id is a's)
   Loaded with `defer`: the title and WHO draw without it (WHO's two buttons wait for it). Uses ui/identity.js and ui/circuit.js.
   storage = a Storage (localStorage) or () => Storage; every read/write is in try/catch.
   ============================================================ */
(function(root, factory){
  var api = factory(root);
  if(typeof module === "object" && module.exports) module.exports = api;
  root.DawnUIBackup = api;
})(typeof self !== "undefined" ? self : this, function(root){

var V = 1, KIND = "dawnblade-backup";
function I(){ return root.DawnUIIdentity || (typeof require === "function" ? require("./identity.js") : null); }
function st(storage){ try { var s = typeof storage === "function" ? storage() : storage; return s || (root.localStorage || null); } catch(e){ return null; } }

/* ---------------- what a player builds alone, besides the record (v9.16) ---------------- */
var NOTE_MAX = 600, TEXT_MAX = 262144, KEYS_MAX = 6000;
var KEEPS = [
  {what: "board", re: /^dawnblade\.(loadout\.[a-z0-9]+|board\.[a-z0-9]+\.[a-z0-9]+\.(1st|2nd))$/},
  {what: "note", re: /^dawnblade\.guide\.[a-z0-9]+\.[a-z0-9]+$/},
  {what: "shelf", re: /^dawnblade\.shelf\.[A-Za-z0-9_.:-]{1,120}$/},   /* games kept to look back on (ui/shelf.js, v9.35) */
  {what: "sum", re: /^dawnblade\.sum\.[A-Za-z0-9_.:-]{1,120}$/},   /* the numbers of one game each, for your numbers over many (ui/sums.js, v9.37) */
  {what: "game", re: /^dawnblade\.crescendo\.save$/},
  {what: "done", re: /^(dawnui\.tut\.[a-z0-9]+|dawnui\.tip\.[A-Za-z0-9]+|dawn\.tip\.pay|dawnui\.quickpay\.said)$/},
  {what: "old", re: /^dawnblade\.(aiRecord|best|cup(s|\.end)?)$/},   /* what this phone keeps if it has any: the classic board's counts, the tournament that is running and how many were won (ui/cup.js) */
  {what: "set", re: /^(dawnblade\.crescendo\.(last|ranked)|dawnui\.(table\.rules|speed|coach|story|you|opp|sky|quickpay|tips|notice|pile|bigcard|holdact|holdgo|holdcareful|holdplay|holdread|autopitch|autopass|allart|clock|audio\.(muted|volume)))$/}
];
function whatOf(k){ for(var i = 0; i < KEEPS.length; i++) if(KEEPS[i].re.test(k)) return KEEPS[i].what; return null; }
function parsedOr(t, f){ try { return JSON.parse(t); } catch(e){ return f; } }
/* one entry of a file or of this phone: a listed key, a text of a sane length, and JSON where the page writes JSON (its own reader checks the rest) */
function sound(k, v){
  var w = whatOf(k);
  if(!w || typeof v !== "string" || v.length > TEXT_MAX) return null;
  if(/^dawnblade\./.test(k)){ var o = parsedOr(v, null); if(o == null || (w === "note" && (typeof o !== "string" || !o.trim())) || (w === "game" && !(o.rec && typeof o.rec === "object"))) return null; }
  return w;
}
function cleanKept(raw){
  var out = {}, n = 0;
  if(raw && typeof raw === "object" && !Array.isArray(raw)) Object.keys(raw).forEach(function(k){ if(n < KEYS_MAX && sound(k, raw[k])){ out[k] = raw[k]; n++; } });
  return out;
}
function kept(storage){
  var s = st(storage), raw = {};
  try { for(var i = 0; s && i < s.length; i++){ var k = s.key(i); if(whatOf(k || "")) raw[k] = s.getItem(k); } } catch(e){}
  return cleanKept(raw);
}
/* a note typed on each phone for the same matchup: one inside the other keeps the longer, two that fit are joined, else the file's */
function joinNotes(here, file){
  var a = parsedOr(here, ""), b = parsedOr(file, "");
  if(typeof a !== "string" || b.indexOf(a) >= 0) return file;
  if(a.indexOf(b) >= 0) return here;
  return a.length + b.length < NOTE_MAX ? JSON.stringify(b + "\n" + a) : file;
}
/* was the saved game played out after this backup was made? (the record holds its seed, both heroes and when it ended) */
function playedOut(save, circuit){
  var r = save && save.rec;
  return !!(r && circuit && (circuit.games || []).some(function(g){ return g.seed != null && String(g.seed) === String(r.seed) && g.me === r.hero && g.foe === r.foe && g.at >= (save.at || 0); }));
}
var LAST = {sum: 1, shelf: 2};   /* a full phone takes what was typed and chosen first, the kept games last */
/* -> what did not fit, {key: text}: the page says so (Gem, J607; until v9.98 it was left out without a word) */
function putKept(storage, map, circuit){
  var s = st(storage), left = {}; if(!s) return left;
  Object.keys(map).sort(function(a, b){ return (LAST[whatOf(a)] || 0) - (LAST[whatOf(b)] || 0); }).forEach(function(k){
    try {
      var w = whatOf(k), v = map[k], here = s.getItem(k);
      if(here != null && here !== ""){
        if(w === "old" || w === "shelf" || w === "sum") return;
        if(w === "done"){ if(!(+v > +here)) return; }
        if(w === "game" && sound(k, here)) return;   /* a broken one here never keeps a good one out (J400) */
        if(w === "note") v = joinNotes(here, v);
      }
      if(w === "game" && playedOut(parsedOr(v, null), circuit)) return;
      s.setItem(k, v);
    } catch(e){ left[k] = map[k]; }   /* one that does not fit is skipped; the rest still land */
  });
  return left;
}
/* the player's words for what a file holds (ui/select.js says them after a save and after a restore) */
function contents(circuit, map){
  var n = {}, out = [], many = function(c, one, more){ if(c) out.push(c === 1 ? one : c + " " + more); };
  Object.keys(map || {}).forEach(function(k){ var w = whatOf(k); n[w] = (n[w] || 0) + 1; });
  if((circuit && circuit.games && circuit.games.length) || n.old) out.push("your record");
  many(n.board, "a sideboard", "sideboards"); many(n.note, "a matchup note", "matchup notes");
  if(n.set || n.done) out.push("your settings");
  many(n.shelf, "a game to look back on", "games to look back on"); many(n.sum, "the numbers of a game", "games' numbers");
  if(n.game) out.push("your game in progress");
  return out.length > 1 ? out.slice(0, -1).join(", ") + " and " + out[out.length - 1] : out[0] || "";
}

function exportText(rec, circuit, more){
  return JSON.stringify({kind: KIND, v: V, secret: rec.secret, name: I().cleanName(rec.name), created: rec.created, circuit: circuit || null, kept: cleanKept(more)});
}
function importText(text){
  var o, t = String(text == null ? "" : text).trim();
  if(!t) return {ok: false, why: "That file is empty."};
  try { o = JSON.parse(t); } catch(e){ return {ok: false, why: t.indexOf('{"kind":"' + KIND + '"') === 0 ? "That backup is cut short: part of the file is missing. Save it again where you made it." : "That file is not a Dawnblade backup."}; }
  if(!o || o.kind !== KIND) return {ok: false, why: "That file is not a Dawnblade backup."};
  if(o.v !== V) return {ok: false, why: "That backup was made by a newer Dawnblade. Update the page and try again."};
  var rec = I().cleanRec({v: V, secret: o.secret, name: o.name, created: o.created, welcomed: true});
  if(!rec) return {ok: false, why: "That backup is damaged: its player ID cannot be read."};
  return {ok: true, rec: rec, circuit: o.circuit && typeof o.circuit === "object" && !Array.isArray(o.circuit) ? o.circuit : null, kept: cleanKept(o.kept)};
}
/* apply a read backup: the identity is replaced; the campaign record is MERGED (`merge`: a game in both is kept once; an empty
   record takes the backup whole, marks and folded cells included); the rest as the header says. Circuit = ui/circuit.js's API (DawnCircuit). */
function restoreFrom(storage, parsed, Circuit){
  storage = st(storage);   /* the page says null for "this phone": to ui/circuit.js that is no storage at all, and the record was dropped without a word (J250) */
  I().save(parsed.rec, storage);
  var C = Circuit || root.DawnCircuit;
  if(parsed.circuit && C){
    var here = C.load(storage), back = C.cleanStore(parsed.circuit);
    if(back) C.save(kin(C, here) ? merge(C, here, back) : back, storage);
  }
  parsed.left = putKept(storage, parsed.kept || {}, C ? C.load(storage) : null);
  return I().load(storage);
}

/* ---------- two records of one player (a restored backup, v9.16) ---------- */
/* the fuller record is the base and the other's games are recorded onto it, each once; the marks a record cannot rebuild from its games
   (a day, a best, a pair whose game was folded away) are joined. A base that has folded games takes none older than its oldest kept one:
   those may already be inside its folded counts, and a game is never counted twice. */
function copy(x){ return JSON.parse(JSON.stringify(x)); }
function weight(s){ var n = s.games.length; Object.keys(s.folded).forEach(function(k){ Object.keys(s.folded[k]).forEach(function(h){ var c = s.folded[k][h]; n += c.w + c.l + c.d; }); }); return n; }
/* a record that says anything at all: a game, a folded count, or a mark that outlived its game (J428) */
function kin(C, s){ return weight(s) > 0 || JSON.stringify(s.marks) !== JSON.stringify(C.empty("d").marks); }
function merge(C, a, b, heroes){
  var bBase = weight(b) > weight(a), base = bBase ? b : a, other = bBase ? a : b, out = copy(base), from = -Infinity;
  if(weight(base) > base.games.length) from = base.games.reduce(function(m, g){ return Math.min(m, g.at); }, Infinity);
  other.games.forEach(function(g){ var r = g.at >= from ? C.record(out, g, heroes) : null; if(r) out = r.store; });
  out.games.sort(function(x, y){ return x.at - y.at; });
  var m = out.marks, o = other.marks;
  Object.keys(o.beat).forEach(function(h){ var l = m.beat[h] = m.beat[h] || []; o.beat[h].forEach(function(f){ if(l.indexOf(f) < 0) l.push(f); }); });
  Object.keys(o.road).forEach(function(f){ if(!m.road[f] || o.road[f].at < m.road[f].at) m.road[f] = copy(o.road[f]); });
  Object.keys(o.days).forEach(function(d){ if(!m.days[d]) m.days[d] = copy(o.days[d]); });
  if(o.best.fastWin && (!m.best.fastWin || o.best.fastWin.turns < m.best.fastWin.turns)) m.best.fastWin = copy(o.best.fastWin);
  if(o.best.closeWin && (!m.best.closeWin || o.best.closeWin.life < m.best.closeWin.life)) m.best.closeWin = copy(o.best.closeWin);
  if(o.best.peak && (!m.best.peak || o.best.peak.rating > m.best.peak.rating)) m.best.peak = copy(o.best.peak);
  m.best.run = Math.max(m.best.run, o.best.run, C.runOf(out.games));
  m.streak.best = Math.max(m.streak.best, o.streak.best);
  if(o.summit && (!m.summit || o.summit.at < m.summit.at)) m.summit = copy(o.summit);
  out.device = a.device; out.created = Math.min(a.created, b.created); out.flag = null;
  return out;
}

return {KEEPS: KEEPS, kept: kept, contents: contents, exportText: exportText, importText: importText, merge: merge, restore: restoreFrom};
});
