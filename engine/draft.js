/* ============================================================
   engine/draft.js — DawnDraft: THE HERO DRAFT, PURE (B7a, docs/MULTIPLAYER.md 4.3; rulings: user, 2026-12-03, 2027-01-02).

   Two calls, four bans, six picks, and a secret choice of one of your three. It deals nothing, sends nothing and reads no card: the lobby carries its
   words (B7b), the board draws it (B8), and a computer drafts with it alone.

   THE STATE is one list and two small records, and nothing in it says whose step it is:
       {pool, winner, log: [{seat, k, x, auto?}], seals: [c, c], open: [hero, hero]}
       pool     the hero keys this draft may use, in one order both phones know (the table's own bans are gone from it already); at least MIN_POOL
       winner   who won the flip: the lobby's seal and opening, as for `first: "random"`; nobody throws
       log      TWELVE WORDS IN ONE FIXED ORDER. Its length says which one comes next (`WORDS`), so a step can never be stored wrong
                  0 call     the winner of the flip chooses who starts the GAME: play first, play second
                  1 call     the other one chooses who starts the DRAFT: draft first, draft second. One flip, two levers, and nobody
                             holds both (RULING, user, 2027-01-02; before it the winner took either of them and could leave the other one thin)
                  2-5 ban    taking turns from whoever drafts first; x null: the ban is let go
                  6-11 pick  taking turns, three each
       seals    then each seat seals the hero it will play, in any order; open: and shows it once both are sealed

   WHAT MAY BE PICKED: a hero nobody banned and this seat does not hold. One the other seat holds is a MIRROR, once a seat. With nine heroes the last pick
   always has something left (four gone, five open: whoever has used its mirror looks at four held at the most); with eight it may not (test/draft.test.js finds the line).

     newDraft({pool, winner})            a draft, or null where it could not be finished
     stepOf(s) -> {k: "call" | "ban" | "pick", seat, n} · {k: "choice"} · {k: "open"} · {k: "done"}
     waitingOn(s) -> [seats]             who has to speak now
     legal(s, seat) -> [x]               what that seat may say now; for the choice, its own three
     reduce(s, m) -> {state, error}      error {why, dup?}. A refusal leaves the state as it was. A word said again (the same place, the same word) is `dup`
                                         and harmless, as everywhere in engine/lobby.js; another word in a place that is filled is refused
     word(s, seat, x, auto) -> m         {t: "draft", k, n, seat, x, auto?}
     chooseFor(seat, hero, rand) -> {seal, open}    send `seal` now, keep `open` until `canOpen(s, seat)`: as a sealed throw
     defaultFor(s, seat, most) -> x      what silence means: first, for both calls · no ban · the hero of `most` (the keys this player plays most, most
                                         first) that is still open. The other phone cannot know that list and checks only that the hero may be taken
     holds(s, seat) · banned(s) · mirrors(s, seat) · result(s) -> {heroes: [a, b], first} | null

   THE COMPUTER drafts from one table of win rates (data/matchups.js, made by tools/matchups.js) and never sees more than its seat may:
     draftAct(s, seat, table, rng, taste) -> {x, rng, eyes}   the same state, table, rng and taste always say the same. `eyes`: up to two other heroes it weighed,
                                         the likeliest first: where a player across the table would be looking
     tasteOf(pool, rng) -> {taste, rng}  AN EVENING'S OWN TASTE (B8): what the table says is the same every night, and a foe that always bans the same three is dull.
                                         A number for each hero, TASTE points either way: it takes what it likes sooner and bans what it dislikes. tools/drafts.js
                                         measures what that costs (its header). Without one the computer drafts by the table alone
     At the choice both sides pick one of three blind, which is a small game of its own: `mix` solves it, and the computer draws from that answer, so nobody can
     read it and nobody can punish it. A pick is weighed by what that game would be worth with it. A ban goes against the strongest heroes, not always the
     strongest: a practice draft that is the same every evening is no practice.
     IT IS ABOUT HOW THE COMPUTER'S OWN HAND PLAYS THESE DECKS, never advice: no page shows it to a player (RULING, user, 2026-12-26).
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(require("./sha256.js"), require("./rng.js"));
  else root.DawnDraft = factory(root.DawnSHA, root.DawnRNG);
})(typeof self !== "undefined" ? self : this, function(SHA, RNG){

const MIN_POOL = 9, HOLD = 3;
/* who speaks each word: "w" the winner of the flip, "o" the other one, 0 whoever drafts first, 1 whoever drafts second */
const WORDS = [["call", "w"], ["call", "o"], ["ban", 0], ["ban", 1], ["ban", 0], ["ban", 1], ["pick", 0], ["pick", 1], ["pick", 0], ["pick", 1], ["pick", 0], ["pick", 1]];
const DRAFT = ["draft-first", "draft-second"], PLAY = ["play-first", "play-second"], CALLS = PLAY.concat(DRAFT);
const HERO_RE = /^[a-z0-9]{1,32}$/, SEAL_RE = /^[0-9a-f]{64}$/;
const isSeat = x => x === 0 || x === 1;

function newDraft(o){
  const pool = o && o.pool;
  if(!Array.isArray(pool) || pool.length < MIN_POOL || !isSeat(o.winner) || new Set(pool).size !== pool.length || !pool.every(h => typeof h === "string" && HERO_RE.test(h))) return null;
  return {pool: pool.slice(), winner: o.winner, log: [], seals: [null, null], open: [null, null]};
}

/* ---- read off the list ---- */
/* the seat that holds the first of a pair ("draft-first" | "play-first"), once somebody has spoken of that pair */
function called(s, pair){
  const e = s.log.slice(0, 2).find(x => pair.indexOf(x.x) >= 0); if(!e) return null;
  return e.x === pair[0] ? e.seat : 1 - e.seat;
}
const drafter = s => called(s, DRAFT), starter = s => called(s, PLAY);
function stepOf(s){
  const n = s.log.length;
  if(n < WORDS.length){ const [k, w] = WORDS[n]; return {k, seat: w === "w" ? s.winner : w === "o" ? 1 - s.winner : w === 0 ? drafter(s) : 1 - drafter(s), n}; }
  if(s.seals[0] == null || s.seals[1] == null) return {k: "choice"};
  return s.open[0] == null || s.open[1] == null ? {k: "open"} : {k: "done"};
}
const banned = s => s.log.filter(e => e.k === "ban" && e.x != null).map(e => e.x);
const holds = (s, seat) => s.log.filter(e => e.k === "pick" && e.seat === seat).map(e => e.x);
/* how many of a seat's picks the other one held already */
function mirrors(s, seat){ let n = 0; const theirs = new Set(); s.log.forEach(e => { if(e.k !== "pick") return; if(e.seat !== seat) theirs.add(e.x); else if(theirs.has(e.x)) n++; }); return n; }
function waitingOn(s){
  const st = stepOf(s); if(st.seat != null) return [st.seat]; if(st.k === "done") return [];
  const slots = st.k === "choice" ? s.seals : s.open; return [0, 1].filter(i => slots[i] == null);
}
function legal(s, seat){
  const st = stepOf(s); if(waitingOn(s).indexOf(seat) < 0) return [];
  if(st.k === "call") return (st.n ? DRAFT : PLAY).slice();
  if(st.k === "choice" || st.k === "open") return holds(s, seat);
  const out = new Set(banned(s)); if(st.k === "ban") return [null].concat(s.pool.filter(h => !out.has(h)));
  const mine = holds(s, seat), theirs = holds(s, 1 - seat), spent = mirrors(s, seat) > 0;
  return s.pool.filter(h => !out.has(h) && mine.indexOf(h) < 0 && !(spent && theirs.indexOf(h) >= 0));
}
const result = s => stepOf(s).k === "done" ? {heroes: s.open.slice(), first: starter(s)} : null;

/* ---- the words ---- */
function word(s, seat, x, auto){ const st = stepOf(s), m = {t: "draft", k: st.k, n: s.log.length, seat, x}; if(auto) m.auto = 1; return m; }
const choiceValue = (seat, hero) => "draft|" + seat + "|" + hero;
function chooseFor(seat, hero, rand){
  const k = SHA.makeCommit(choiceValue(seat, hero), rand);
  return {seal: {t: "draft", k: "seal", seat, c: k.c}, open: {t: "draft", k: "open", seat, x: hero, nonce: k.nonce}};
}
const canOpen = (s, seat) => stepOf(s).k === "open" && s.open[seat] == null;

function whyNot(s, st, seat, x){
  if(st.k === "call") return CALLS.indexOf(x) < 0 ? "no such call" : st.n ? "who starts the game is settled: this call is the draft's" : "the winner of the flip chooses who starts the game";
  if(s.pool.indexOf(x) < 0) return "that hero is not in this draft";
  if(banned(s).indexOf(x) >= 0) return "that hero is banned";
  if(holds(s, seat).indexOf(x) >= 0) return "you hold that hero already";
  return "one mirror each: you have picked yours";
}
function reduce(s, m){
  const no = (why, dup) => ({state: s, error: dup ? {why, dup: true} : {why}});
  if(!s) return no("no draft"); if(!m || typeof m !== "object" || m.t !== "draft") return no("not a word of the draft"); if(!isSeat(m.seat)) return no("no such seat");
  if(m.auto != null && m.auto !== 1) return no("a word is said by the clock or it is not");
  const st = stepOf(s), put = (slot, v) => { const a = s[slot].slice(); a[m.seat] = v; return {state: {...s, [slot]: a}, error: null}; };
  if(m.k === "seal"){
    if(typeof m.c !== "string" || !SEAL_RE.test(m.c)) return no("that is no seal");
    if(s.seals[m.seat] != null) return s.seals[m.seat] === m.c ? no("sealed already", true) : no("a choice cannot change once it is sealed");
    if(st.k !== "choice") return no("too early: the picks are not over");
    return put("seals", m.c);
  }
  if(m.k === "open"){
    if(s.open[m.seat] != null) return s.open[m.seat] === m.x ? no("shown already", true) : no("a choice cannot change once it is shown");
    if(st.k !== "open") return no("too early: a choice shown now could be answered");
    if(holds(s, m.seat).indexOf(m.x) < 0) return no("that is not one of the three");
    if(!SHA.opens(s.seals[m.seat], choiceValue(m.seat, m.x), m.nonce)) return no("that is not the hero that was sealed");
    return put("open", m.x);
  }
  if(!Number.isInteger(m.n) || m.n < 0) return no("a word without its place");
  if(m.n < s.log.length){ const e = s.log[m.n]; return e.seat === m.seat && e.k === m.k && e.x === m.x ? no("said already", true) : no("that place is filled"); }
  if(m.n > s.log.length || m.n >= WORDS.length) return no("too early: there is a word before it");
  if(m.k !== st.k) return no("this is the time for a " + st.k); if(m.seat !== st.seat) return no("it is the other player's " + st.k);
  if(legal(s, m.seat).indexOf(m.x) < 0) return no(whyNot(s, st, m.seat, m.x));
  const e = {seat: m.seat, k: m.k, x: m.x}; if(m.auto) e.auto = 1;
  return {state: {...s, log: s.log.concat(e)}, error: null};
}
function defaultFor(s, seat, most){
  const can = legal(s, seat); if(!can.length) return undefined;
  const k = stepOf(s).k; if(k === "call") return can[0]; if(k === "ban") return null;
  return (most || []).find(h => can.indexOf(h) >= 0) || can[0];
}

/* ---- the computer ----
   table: {heroes: [key], w: [[win rate of the row against the column, 0 to 100]], first: how often whoever starts wins} */
const TASTE = 30;   /* it costs the computer about one game in a hundred, by its own table, and lets the strong three through often enough (tools/drafts.js --taste) */
const LAST = 3;   /* the secret choice hears a third of the taste (J550): without it the same six heroes always brought the same one, so "Same three" would have held no surprise (what it costs: the same tool) */
const TURNS = 240, NEAR = 5, TOP = 6;   /* rounds of the small game's solution; how far (in win rate) a second-best ban or pick may lie behind; how many are weighed */
/* what a game is worth where both sides choose blind, and how the row player should choose: fictitious play, each side answering all the other has done so far.
   A: rows are mine, the numbers my win rates */
function mix(A){
  const R = A.length, C = A[0].length, row = new Array(R).fill(0), col = new Array(C).fill(0), won = new Array(R).fill(0), lost = new Array(C).fill(0);
  const at = (a, up) => a.reduce((b, v, i) => (up ? v > a[b] : v < a[b]) ? i : b, 0);
  for(let t = 0; t < TURNS; t++){ const i = at(won, true), j = at(lost, false); row[i]++; col[j]++; for(let r = 0; r < R; r++) won[r] += A[r][j]; for(let c = 0; c < C; c++) lost[c] += A[i][c]; }
  return {v: (Math.max(...won) + Math.min(...lost)) / 2 / TURNS, p: row.map(n => n / TURNS)};
}
function reader(table){ const at = {}; table.heroes.forEach((h, i) => { at[h] = i; }); return (a, b) => { const x = table.w[at[a]], v = x && at[b] != null ? x[at[b]] : null; return v == null ? 50 : v; }; }
function tasteOf(pool, rng){ const taste = {}; pool.forEach(h => { const r = RNG.next(rng); rng = r.rng; taste[h] = Math.round((r.v * 2 - 1) * TASTE * 10) / 10; }); return {taste, rng}; }
/* one of the best few, the better the likelier: [[x, score]] */
function near(list, rng){
  const a = list.slice().sort((p, q) => q[1] - p[1] || (p[0] < q[0] ? -1 : 1)).slice(0, TOP), w = a.map(e => Math.exp((e[1] - a[0][1]) / NEAR)), r = RNG.next(rng); let x = r.v * w.reduce((p, q) => p + q, 0);
  let k = a.findIndex((e, i) => { x -= w[i]; return x < 0; }); if(k < 0) k = 0;
  return {x: a[k][0], rng: r.rng, eyes: a.filter((e, i) => i !== k).slice(0, 2).map(e => e[0])};
}
function draftAct(s, seat, table, rng, taste){
  const can = legal(s, seat), k = stepOf(s).k; if(!can.length) return {x: undefined, rng};
  if(k === "call") return {x: s.log.length ? "draft-second" : table.first != null && table.first <= 48 ? "play-second" : "play-first", rng};
  const likes = h => taste && taste[h] || 0, W = reader(table), foe = holds(s, 1 - seat), mine = holds(s, seat);
  if(k === "choice" || k === "open"){ const m = mix(mine.map(a => foe.map(b => W(a, b) + likes(a) / LAST))), r = RNG.next(rng); let x = r.v; for(let i = 0; i < mine.length; i++){ x -= m.p[i]; if(x < 0) return {x: mine[i], rng: r.rng}; } return {x: mine[mine.length - 1], rng: r.rng}; }
  const out = new Set(banned(s)), left = s.pool.filter(h => !out.has(h)), good = h => left.reduce((n, o) => n + (o === h ? 0 : W(h, o)), 0) / Math.max(1, left.length - 1);
  if(k === "ban") return near(left.map(h => [h, good(h) - likes(h)]), rng);
  /* what they may still take is reckoned as the strongest that are open to them */
  const more = left.filter(h => foe.indexOf(h) < 0).map(h => [h, good(h)]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, HOLD - foe.length).map(e => e[0]), all = foe.concat(more);
  return near(can.map(h => { const m = mine.concat(h); return [h, mix(m.map(a => all.map(b => W(a, b)))).v + good(h) / 5 + likes(h) / 2]; }), rng);
}

return {MIN_POOL, HOLD, WORDS, CALLS, newDraft, stepOf, waitingOn, legal, reduce, word, chooseFor, canOpen, defaultFor, holds, banned, mirrors, drafter, starter, result, mix, nearBest: near, ratesOf: reader, tasteOf, draftAct};
});
