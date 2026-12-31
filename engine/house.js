/* ============================================================
   engine/house.js — DawnHouse: THE TABLE'S RULES (docs/MULTIPLAYER.md 4.0 and 4.2, steps B6a and B6c).

   One sheet, said once by the host (its hello, engine/lobby.js), read by the guest before it sits down, carried by the lobby, the kept game, the
   record and every replay of it. A replay with another life total is another game, so nothing about the table's rules is ever agreed elsewhere.

       {life, head, headTo, rope, match, boards, first, heroes, ban, rounds, next, open, back}

       life     0 = as printed, or 10, 30, 40: what both start at
       head     0 to 10 more life for one player; headTo: that chair (always 1 where head is 0, so one table has one spelling)
       rope     "normal" "slow" "fast" "off"      match   whole minutes each for the game: 15, 10, 25, or 0 for none
       boards   may a sideboard be brought? without one every deck is dealt as the computer would (build.js `defaultBoard`)
       first    "throw" the winner of the throw picks · "host" · "guest" · "random" the throw is made for both, and its winner starts
       heroes   "own" each brings one · "same" the guest plays the host's · "random" each phone draws its own · "draft" nobody brings one: they are banned and
                picked in turns (engine/draft.js), and the draft says who starts, so such a sheet has `first: "throw"`, one game and `next: "any"`: one spelling
       ban      hero keys nobody may sit down as, in order, none twice
       rounds   1, or 3: a best of three (ui/round.js counts it)
       next     who may bring another hero to a further round: "any" · "loser" alone · "same" nobody
       open     do both hands lie open? each phone shows its own (ui/nettable.js)
       back     may a move be taken back, if the other player says yes? (engine/back.js)

   PURE, AND STRICT WHERE IT COUNTS. `readRules` takes a sheet off a wire or a file and answers it only when every key and every value is one of these, in
   the one spelling; anything else is null and the table is refused in words. `makeRules` is for this phone's own choices: it fills in and tidies.
   What a rule DOES lives with the thing it changes: the life in build.js (`lifeAt`), the time in clock.js (`openClock` takes `clockOf`), the seat
   and the heroes in lobby.js.

     STANDARD     the clock, the sideboards, the printed life; everybody brings a hero
     DRAFTED      the same table with its heroes drafted: the one sheet a ranked table takes (lobby.js `ranksTo`; the server asks the same)
     QUIET        Standard without its clock: what a table between two programs means when it says nothing
     readRules(x) · makeRules(patch) · sameRules(a, b) · notStandard(sheet) -> the keys that are not Standard's
     clockOf(sheet) -> what clock.js opens with
     heroless(sheet)     does nobody bring a hero to this table? (random, draft)
     houseRules(sheet)   does it change what a win is worth? (such a game goes in the history and earns nothing: ui/circuit.js)
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory();
  else root.DawnHouse = factory();
})(typeof self !== "undefined" ? self : this, function(){

const HEAD_MAX = 10, BAN_MAX = 64, HERO_RE = /^[a-z0-9]{1,32}$/;
/* the first of each is Standard's */
const VALUES = {
  life: [0, 10, 30, 40], headTo: [1, 0], rope: ["normal", "off", "slow", "fast"], match: [15, 0, 10, 25],
  rounds: [1, 3], next: ["any", "loser", "same"], open: [false, true], back: [false, true],
  boards: [true, false], first: ["throw", "host", "guest", "random"], heroes: ["own", "same", "random", "draft"]
};
const KEYS = ["life", "head", "headTo", "rope", "match", "boards", "first", "heroes", "ban", "rounds", "next", "open", "back"];
const STANDARD = Object.freeze({life: 0, head: 0, headTo: 1, rope: "normal", match: 15, boards: true, first: "throw", heroes: "own", ban: Object.freeze([]),
  rounds: 1, next: "any", open: false, back: false});

function readRules(x){
  if(!x || typeof x !== "object" || Array.isArray(x) || Object.keys(x).length !== KEYS.length) return null;
  for(const k of Object.keys(VALUES)) if(!Object.prototype.hasOwnProperty.call(x, k) || VALUES[k].indexOf(x[k]) < 0) return null;
  if(!Number.isInteger(x.head) || x.head < 0 || x.head > HEAD_MAX || (x.head === 0 && x.headTo !== 1)) return null;
  if(x.heroes === "draft" && (x.first !== "throw" || x.rounds !== 1 || x.next !== "any")) return null;
  if(!Array.isArray(x.ban) || x.ban.length > BAN_MAX || !x.ban.every((h, i) => typeof h === "string" && HERO_RE.test(h) && (i === 0 || x.ban[i - 1] < h))) return null;
  const out = {}; KEYS.forEach(k => { out[k] = k === "ban" ? x.ban.slice() : x[k]; });
  return out;
}
function makeRules(p){
  const s = {...STANDARD, ban: [], ...(p || {})};
  s.head = Math.max(0, Math.min(HEAD_MAX, Math.floor(Number(s.head)) || 0)); if(!s.head) s.headTo = 1;
  if(s.heroes === "draft") Object.assign(s, {first: "throw", rounds: 1, next: "any"});
  s.ban = Array.from(new Set(Array.isArray(s.ban) ? s.ban.map(String) : [])).sort();
  const o = {}; KEYS.forEach(k => { o[k] = s[k]; });
  return readRules(o) || readRules(STANDARD);
}
const sameRules = (a, b) => { const x = readRules(a), y = readRules(b); return !!x && !!y && JSON.stringify(x) === JSON.stringify(y); };
const notStandard = s => { const r = readRules(s); return r ? KEYS.filter(k => k !== "headTo" && JSON.stringify(r[k]) !== JSON.stringify(STANDARD[k])) : []; };
const clockOf = s => { const r = readRules(s); return {match: r && r.match ? r.match * 60 : false, rope: r && r.rope !== "off" ? r.rope : false, cup: false}; };
const houseRules = s => { const r = readRules(s); return !!r && !!(r.life || r.head || r.open || r.back); };
const heroless = r => !!r && (r.heroes === "random" || r.heroes === "draft");
const DRAFTED = Object.freeze(makeRules({heroes: "draft"}));
const QUIET = Object.freeze(makeRules({rope: "off", match: 0}));

return {KEYS, VALUES, HEAD_MAX, STANDARD, DRAFTED, QUIET, readRules, makeRules, sameRules, notStandard, clockOf, houseRules, heroless};
});
