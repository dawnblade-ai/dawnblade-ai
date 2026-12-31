/* test/helpers/leanplay.js — a whole LEAN match through two real sessions (moved out of test/leanaudit.test.js for the server's
   record drill, test/serverlean.test.js): `negotiate` runs the lean lobby to "ready", `play` steps two lean sessions to the end. */
const assert = require("node:assert/strict");
const L = require("../../engine/lobby.js");
const {loopback} = require("./wires.js");
const DR = require("../../engine/draft.js"), N = require("../../engine/net.js");
const V = require("../../engine/view.js");
const B = require("../../engine/build.js");
const G = require("../../engine/game.js");
const Wr = require("../../engine/wire.js");
const C = require("../../engine/cards.js");
const S = require("../../tools/selfplay.js");
const {J, SP, W, DB} = S;
const seeded = n => { let x = (n * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const opts = () => ({db: DB, heroes: Object.fromEntries(W.HEROES.map(h => [h.k, h])),
  decks: Object.fromEntries(W.HEROES.map(h => [h.k, G.parseDeck(W.DECKS[h.k])]))});
const picks = k => { const o = opts(), h = o.heroes[k];
  return B.defaultPicks(B.gearSlots(o.decks[k].gear.map(e => C.resolveEntry(o.db, e, (h.code || "").slice(0, 3))))); };
const slim = a => a && a.rv ? {...a, rv: a.rv.map(r => ({...r, card: C.slimCard(r.card, DB)}))} : a;
const fat = a => a && a.rv ? {...a, rv: a.rv.map(r => ({...r, card: C.fatCard(r.card, DB)}))} : a;

/* two public keys shaped as the lobby wants them; a drill that signs hands its own pair (`o.pks`), and `o.rules` is the host's sheet (engine/house.js) */
const PKS = ["A".repeat(87), "B".repeat(87)];
/* a ranked table drafts (v9.83): the words that end with `keys` across from each other and seat 0, who wins the flip, on the play. Nobody is banned */
function drafted(s, keys){
  const put = w => { const r = L.reduce(s, L.draftWord(w)); assert.equal(r.error, null, JSON.stringify([w, r.error])); s = r.state; }, rest = Object.keys(W.DECKS).filter(k => !keys.includes(k)), opens = [];
  for(let i = 0; L.stepOf(s) === "draft"; i++){
    const d = s.draft, st = DR.stepOf(d);
    if(st.k === "call") put(DR.word(d, st.seat, d.log.length ? "draft-first" : "play-first"));
    else if(st.k === "ban") put(DR.word(d, st.seat, null));
    else if(st.k === "pick") put(DR.word(d, st.seat, DR.holds(d, st.seat).length ? rest[i] : keys[st.seat]));
    else if(st.k === "choice"){ const seat = opens.length, c = DR.chooseFor(seat, keys[seat], seeded(41 + seat)); opens.push(c.open); put(c.seal); }
    else put(opens.shift());
  }
  assert.deepEqual(s.heroes, keys); assert.equal(s.first, 0); return s;
}
function negotiate(keys, o){
  o = o || {}; const pks = o.pks || PKS;
  const a = L.throwSeal(0, 0, "paper", seeded(3)), b = L.throwSeal(1, 0, "rock", seeded(4));
  const st = o.starts || [], bx = L.sideboard(0, picks(keys[0]), {}, seeded(5), st[0]), by = L.sideboard(1, picks(keys[1]), {}, seeded(6), st[1]);   /* starts: each seat's `board.start` (J473) */
  const dr = !!o.rules && o.rules.heroes === "draft";
  let s = L.newLobby({lean: true, ...(dr ? {pool: Object.keys(W.DECKS)} : {})});
  for(const m of [L.hello(0, "b", true, o.rules), L.hello(1, "b", true), ...(dr ? [] : [L.hero(0, keys[0]), L.hero(1, keys[1])]), a.seal, b.seal, a.open, b.open]) s = L.reduce(s, m).state;
  s = dr ? drafted(s, keys) : L.reduce(s, L.seating(0, "first")).state;
  for(const m of [bx.seal, by.seal, bx.open, by.open]) s = L.reduce(s, m).state;
  const d0 = L.deckCommitMsg(seeded(21), 0, s.boards[0], pks[0]), d1 = L.deckCommitMsg(seeded(22), 1, s.boards[1], pks[1]);
  const sc = L.seedCommitMsg(seeded(9), 0);
  for(const m of [d0.msg, d1.msg, sc.msg, L.seedAnswer(seeded(31)), L.seedReveal(sc.seedH, 0)]){
    const r = L.reduce(s, m); assert.equal(r.error, null, m.t); s = r.state; }
  assert.equal(L.stepOf(s), "ready");
  return {s, deckSeeds: [d0.deckSeed, d1.deckSeed]};
}
const deal = spec => { const m = B.buildMatch(spec, {...opts(), ...(module.exports.CTR0 ? {ctr0: module.exports.CTR0} : {})});   /* CTR0: the first uid, where the rehearsed function starts elsewhere */
  return J.newMatch({builds: m.builds, names: m.names, heroKeys: m.heroKeys, first: m.first, seed: m.seed, ...(module.exports.ASK ? {askPitch: [true, true]} : {})}); };   /* ASK: as a page and the server deal it, the pitch order a question (tools/supabase-rehearse.js) */
/* the auditor's whole game, as a phone builds it once both seeds are open */
const truthOf = (lob, deckSeeds) => ({...deal(L.matchSpec(lob, {deckSeeds})), lean: true});
const audit = (lob, deckSeeds, log, mine) => N.auditLean({truth: truthOf(lob, deckSeeds), log, reduce: J.reduce, common: V.common,
  leanCopy: V.leanCopy, hash: Wr.hash, clock: L.clockOf(lob.rules), level: V.level, unpack: fat, mine});

/* play a lean game through two real sessions; the truth (whole) steps beside them only to pick each move */
function play(keys, o){
  o = o || {};
  const {s: lob, deckSeeds} = negotiate(keys, o);
  let truth = truthOf(lob, deckSeeds);
  const lb = loopback(), ends = [lb.a, lb.b];
  const ss = [0, 1].map(seat => N.createSession({seat, host: seat === 0, lean: true,
    state: V.leanCopy(deal(L.matchSpec(lob, {seat, deckSeed: deckSeeds[seat]})), seat),
    reduce: J.reduce, legal: J.legal, seal: J.seal, clock: L.clockOf(lob.rules), wall: Array.isArray(o.wall) ? o.wall[seat] : o.wall, stamp: (o.stamp && o.stamp[seat]) || J.ownReveals, common: V.common,
    pack: slim, unpack: fat, send: m => ends[seat].send(m)}));
  ends[0].session = ss[0]; ends[1].session = ss[1];
  ss[1].join();
  let n = 0;
  for(let k = 0; k < (o.max || 4000) && !truth.over; k++){
    let moved = false;
    for(const seat of [0, 1]){
      const a = SP.act(truth, seat, {search: false});
      if(!a || J.legal(truth, a, seat)) continue;
      if(ss[seat].submit(a)) continue;
      const log = ss[0].log();
      for(; n < log.length; n++){ const r = J.reduce(truth, fat(log[n].action), log[n].seat); assert.equal(r.error, null); truth = r.state; }
      moved = true; break;
    }
    if(!moved || (o.until && o.until(ss))) break;
  }
  return {lob, deckSeeds, ss, truth};
}

module.exports = {PKS, seeded, opts, picks, slim, fat, negotiate, deal, truthOf, audit, play};
