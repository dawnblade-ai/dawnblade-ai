/* ============================================================
   engine/back.js — DawnBack: TAKE BACK A MOVE (docs/MULTIPLAYER.md 4.2, "B6c as built"). A friends' table whose sheet says `back`.

   A move taken back is itself a MOVE IN THE LOG: `{t: "back", to: n, at: m}` puts the game where it stood after move n, and the log goes on from m. Nothing already
   agreed is unsaid: every signature, every hash and the whole record still hold, a page that was away replays it like any other move, and the audit can too.
   It is played by the player who ALLOWED it, never by the one who asked, so no phone can take a move back alone.

     newLine(state, clock?)               the game's timeline: what the board was after each move, and which moves still count
     entry(line, c, state, clock) -> line one more move ({seq, seat, action, d?}) and what it came to. A "back" cuts the timeline
     at(line, n) -> {state, clock}
     find(line, seat) -> {to, at, move} | {why}      the move `seat` may ask back: its newest own choice, with the price paid for it and all that came after. The asker's own phone asks
     mayBack(line, seat, action) -> why | null          may this "back" be played, `seat` being the one who allows it? Read off what both phones see, so both answer alike
     effective(log) -> log                           what was played in the end: no "back", and nothing a "back" undid
     look(state, seat) -> the cards of its own deck `seat` has been shown and not drawn

   NOTHING THAT WAS SEEN IS UNSEEN (**CEO**; the user may overrule it): the move stays once a card has been drawn, a deck was turned over or searched, chance was asked,
   or the other player has shown a card since. What the asker showed is the asker's own loss, so a card played by mistake can come back.
   Both phones read this off what both can see, so they always agree; what only the asker's own phone knows (the cards of its deck, and that it was shown the top one) that phone refuses.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(require("./judge.js"));
  else root.DawnBack = factory(root.DawnJudge);
})(typeof self !== "undefined" ? self : this, function(J){

const isBack = a => !!a && a.t === "back";
const newLine = (state, clock) => ({n: 0, pts: [{state, clock: clock || null}], moves: []});
function entry(L, c, state, clock){
  const pts = L.pts.slice(); pts[c.seq] = {state, clock: clock || null};
  return {n: c.seq, pts, moves: isBack(c.action) ? L.moves.filter(m => m.seq <= c.action.to) : L.moves.concat({seq: c.seq, from: L.n, seat: c.seat, action: c.action, d: c.d ? 1 : 0})};
}
const at = (L, n) => L.pts[n] || null;

/* a choice stands alone: no price is being paid there and no question is open */
const clean = g => !J.pendingOf(g) && !g.prompt && !(g.promptQ && g.promptQ.length);
const rngKey = g => JSON.stringify(g.rng || null), size = (g, i) => (g.sides[i].deck || []).length;
/* A DECK THAT IS AS LONG AS IT WAS MAY BE ANOTHER DECK (J348): an end of turn puts two pitched cards under it and two are drawn. The other phone holds only blanks for
   this deck, so its cards cannot be compared there; the pitch zone is open to both, and that it emptied is what both can read */
const pitched = (g, i) => (g.sides[i].pitch || []).length;
const cardsOf = (g, i) => (g.sides[i].deck || []).map(c => c && String(c.uid)).join();
const shown = (a, owner) => (Array.isArray(a && a.rv) ? a.rv : []).some(r => r && r.owner === owner);
const look = (g, seat) => { const o = new Set(), r = g.revealed, own = new Set((g.sides[seat].deck || []).map(c => c && String(c.uid)));
  if(r && (r._to == null || r._to === seat) && r.uid != null) o.add(String(r.uid));
  const p = g.prompt; if(p && (p.side || 0) === seat) (p.cards || []).forEach(c => { if(c && own.has(String(c.uid))) o.add(String(c.uid)); });
  return o; };

/* what has been seen since choice `i` of the timeline that nobody can unsee, or null */
function seen(L, i, seat){
  const was = L.pts[L.moves[i].from].state; let before = was;
  for(const x of L.moves.slice(i)){ const g = L.pts[x.seq].state;
    if(shown(x.action, 1 - seat)) return "A card was shown since. It cannot be taken back.";
    if(size(g, seat) < size(was, seat)) return "You have drawn since. It cannot be taken back.";
    if([0, 1].some(k => size(g, k) !== size(was, k))) return "A deck has changed since. It cannot be taken back.";
    if([0, 1].some(k => pitched(g, k) < pitched(before, k))) return "Pitched cards went under a deck since. It cannot be taken back.";
    if(rngKey(g) !== rngKey(was)) return "Chance had its say since. It cannot be taken back.";
    before = g; }
  return null;
}
/* a choice of `seat`'s that can stand by itself: its own move, not the clock's, with no price half paid before it */
const choice = (L, i, seat) => { const m = L.moves[i]; return m.seat === seat && !m.d && clean(L.pts[m.from].state); };
/* a pass with nothing to play is no choice worth going back to (read on the asker's own phone, which knows its hand) */
const idle = (L, i, seat) => L.moves[i].action.t === "pass" && !J.moves(L.pts[L.moves[i].from].state, seat).length;

function find(L, seat){
  const now = L.pts[L.n].state; if(!now || now.over) return {why: "The game is over."};
  let i = L.moves.length - 1; while(i >= 0 && !(choice(L, i, seat) && !idle(L, i, seat))) i--;
  if(i < 0) return {why: "There is no move of yours to take back."};
  const why = seen(L, i, seat); if(why) return {why};
  /* the asker's own phone knows more: every card of its deck, and the top of it, looked at and left there */
  if(L.moves.slice(i).some(x => cardsOf(L.pts[x.seq].state, seat) !== cardsOf(L.pts[L.moves[i].from].state, seat))) return {why: "Your deck has changed since. It cannot be taken back."};
  const had = look(L.pts[L.moves[i].from].state, seat);
  if(L.moves.slice(i).some(x => [...look(L.pts[x.seq].state, seat)].some(u => !had.has(u)))) return {why: "You have seen a card of your deck since. It cannot be taken back."};
  return {to: L.moves[i].from, at: L.n, move: L.moves[i]};
}
function mayBack(L, seat, a){
  if(!isBack(a) || !Number.isInteger(a.to) || !Number.isInteger(a.at)) return "that is no move";
  if(a.at !== L.n) return "the game has moved on";
  const st = L.pts[L.n].state; if(!st || st.over) return "the game is over";
  const i = L.moves.findIndex((m, k) => m.from === a.to && choice(L, k, 1 - seat));
  return i < 0 ? "there is no such move to take back" : seen(L, i, 1 - seat);
}
/* [{seq, seat, action, ...}] as the session keeps it: the moves that count, numbered as they were */
const effective = log => log.reduce((o, c) => isBack(c.action) ? o.filter(x => x.seq <= c.action.to) : o.concat(c), []);

return {isBack, newLine, entry, at, find, mayBack, effective, look};
});
