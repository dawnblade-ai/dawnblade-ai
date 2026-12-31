/* ============================================================
   engine/parley.js — DawnParley: A RANKED TABLE BEFORE ITS DEAL (docs/MULTIPLAYER.md "B7c as built").

   A game is judged by its signed heads (engine/heads.js, engine/court.js). Before the deal there is no game yet: there is a lobby, a throw or a draft, two
   sideboards and a seed. Here every word a phone says in that lobby is SIGNED INTO ITS OWN LIST: word 0, word 1, word 2. The other phone keeps the list. The two
   lists, put through engine/lobby.js's own reducer, are the whole lobby, so the server can say whose word is missing without having heard one while all went well.

     {m, g}     a word: the lobby's own message, and its owner's signature over (the table, the chair, its place in the list, the message)
     text(table, seat, i, m)      what is signed. It begins with a name of its own, so a word can never be read as the head of a game or as a step in one, and it
                names the table; the key was made for this one game. The message is spelled with its keys in order: a store may hand them back in another
     joined(lists, {code, pool})  -> {lob, at: [n, n], whole}: the lobby the two lists make, and how many words of each it could use. `whole`: all of them
     owing(lob, commits?) -> [seats]      whose word is missing. With `commits`, what the server holds: a deck shown to the other phone and never to the server is still owed
     most(lob) -> seconds         what a person has for the word that is missing; 0 where a phone says it by itself
     readWords(q) -> [{from, ws}, {from, ws}] | null        a phone's word to the server, off the wire
     clockWord(court, o, now, t) -> {court, early?}            the judge's clock over such a word

   THE CLOCK IS THE GAME'S OWN (engine/court.js): one record in the table's row, and one budget. What a seat spends here is gone from its two minutes of the game.
   It is run by the one who waits: whoever owes a word themself can call nobody. `left`, once for a place in the list, buys the seconds a person still has.

   TWO TONGUES: one place in one seat's list, two words, both signed by that seat. Nobody else can make that, and an honest page never does (it writes a word
   down before it says it), so it loses the game without a replay.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(require("./lobby.js"), require("./draft.js"), require("./court.js"), require("./sha256.js"));
  else root.DawnParley = factory(root.DawnLobby, root.DawnDraft, root.DawnCourt, root.DawnSHA);
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function(L, DR, Court, SHA){

const T = {GRACE: 45 * 1000};      /* the most a phone may say it has left of a word: the longest one and a half */
/* seconds for a word: **CEO**, the draft's as a friends' table has them (ui/draft.js) and its choice by ruling (user, 2026-12-03) */
const SECS = {throw: 30, seat: 15, call: 15, ban: 30, pick: 30, choice: 10, board: 30};      /* board: a Sideboard still open when the seats are known (J530); a shut one is sent at once */
const WORDS_MAX = 160, TEXT_MAX = 32768;

const canon = v => Array.isArray(v) ? "[" + v.map(canon).join(",") + "]" : v && typeof v === "object" ? "{" + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}" : JSON.stringify(v === undefined ? null : v);
const text = (table, seat, i, m) => "dawnblade-word|" + table + "|" + seat + "|" + i + "|" + canon(m);
const same = (a, b) => canon(a) === canon(b);
/* the two chairs' names to each other on a line that is made again: from the key the server gave these two alone, and no other */
const lineKeys = (key, seat) => { const k = i => SHA.sha256("dawnblade-line|table|" + i + "|" + key); return {mine: k(seat), theirs: k(1 - seat)}; };

/* the lists in any order they can have been said in: each in its own, and a word that is too early waits for the other list. Nothing here is a race: words that do not
   commute (a draft's) name their place */
function joined(lists, o){
  let lob = L.newLobby({code: o && o.code, judge: false, lean: true, pool: o && o.pool});
  const at = [0, 0];
  for(let went = true; went;){
    went = false;
    for(const s of [0, 1]) while(at[s] < lists[s].length){
      const m = lists[s][at[s]].m; if(!m || m.seat !== s) break;
      const r = L.reduce(lob, m); if(r.error || r.state.fault) break;
      lob = r.state; at[s]++; went = true;
    }
  }
  return {lob, at, whole: at[0] === lists[0].length && at[1] === lists[1].length};
}
function owing(s, commits){
  const none = a => [0, 1].filter(i => a[i] == null);
  if(!s || s.fault) return [];
  if(none(s.builds).length) return none(s.builds);
  const st = L.stepOf(s);
  if(st === "throw") return none(s.seals).length ? none(s.seals) : none(s.throws);
  if(st === "seed"){ const d = [0, 1].filter(i => s.deckCs[i] == null || (commits && commits.deckCs[i] == null)); if(d.length) return d; }
  return L.waitingOn(s);
}
function most(s){ const st = s ? L.stepOf(s) : null, k = st === "draft" ? DR.stepOf(s.draft).k : st; return SECS[k] || 0; }

function readWords(q){
  if(!Array.isArray(q) || q.length !== 2) return null;
  for(const l of q) if(!l || typeof l !== "object" || !Number.isInteger(l.from) || l.from < 0 || !Array.isArray(l.ws) || l.from + l.ws.length > WORDS_MAX ||
    !l.ws.every(w => w && w.m && typeof w.m === "object" && !Array.isArray(w.m) && typeof w.g === "string" && w.g.length > 0 && w.g.length <= 128)) return null;
  const out = q.map(l => ({from: l.from, ws: l.ws.map(w => ({m: w.m, g: w.g}))}));
  return JSON.stringify(out).length > TEXT_MAX ? null : out;
}

/* o: {seat: who speaks, owes, at: the words of each list, call, left} */
function clockWord(c0, o, now, t){
  const {seat, owes, at} = o, foe = 1 - seat, c = Court.courtOf(c0), cp = k => { c[k] = c[k].slice(); };
  ["used", "grace", "granted", "calls", "last"].forEach(cp); c.pre = true;
  if(c.on !== null && (at[c.on] > c.n || owes.indexOf(c.on) < 0)){ if(c.on === seat) c.used[seat] += Court.running(c, now); c.on = null; }      /* it spoke; the caller's own word that it did costs it nothing */
  if(c.on === seat && o.left > 0 && c.granted[seat] !== c.n){
    const g = Math.max(0, Math.min(o.left * 1000, T.GRACE, t.GRACE_ALL - c.grace[seat]));
    c.until = now + g; c.grace[seat] += g; c.granted[seat] = c.n;
  }
  if(o.call && c.on === null && owes.indexOf(foe) >= 0 && owes.indexOf(seat) < 0){
    const wait = c.calls[seat] ? (c.calls[seat] < t.CALLS ? t.GAP : t.GAP_LATE) - (now - c.last[seat]) : 0;
    if(wait > 0) return {court: c, early: wait};
    c.on = foe; c.at = now; c.until = 0; c.n = at[foe]; c.calls[seat]++; c.last[seat] = now;
  }
  return {court: c};
}
/* the cards are dealt: the game's own clock begins, with what is left of the budget and nothing else of this one */
const dealtClock = c0 => { const c = Court.courtOf(c0); return {...Court.courtOf(null), used: c.used.slice(), grace: c.grace.slice()}; };
const says = (c, now, t) => ({on: c.on, n: c.n, left: Court.leftOf(c, now, t), grace: c.on === null ? 0 : Math.max(0, c.until - now)});

return {T, SECS, WORDS_MAX, text, same, lineKeys, joined, owing, most, readWords, clockWord, dealtClock, says};
});
