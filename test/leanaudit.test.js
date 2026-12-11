/* test/leanaudit.test.js — M13 S4: THE REVEAL AND THE AUDIT. A whole lean match, the real path end to end: the lean
   lobby negotiates, each phone builds its OWN copy from its own deck seed (`matchSpec(lob, {seat, deckSeed})`), the
   two lean sessions play to the end, each seat opens its deck seed (lobby `deckr`, which must open its commitment),
   and each phone rebuilds the WHOLE game (`matchSpec(lob, {deckSeeds})`) and replays the log (net.js `auditLean`).
   An honest game audits clean from both seats; a truncated log, a forged hash and a FALSE REVEAL (a seat naming a card
   it did not turn over — its foe's copy believes it, so only the audit can see it) each fail at the right commit. */
const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../engine/lobby.js");
const N = require("../engine/net.js");
const V = require("../engine/view.js");
const B = require("../engine/build.js");
const G = require("../engine/game.js");
const Wr = require("../engine/wire.js");
const C = require("../engine/cards.js");
const S = require("../tools/selfplay.js");
const {J, SP, W, DB} = S;

const seeded = n => { let x = (n * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const opts = () => ({db: DB, heroes: Object.fromEntries(W.HEROES.map(h => [h.k, h])),
  decks: Object.fromEntries(W.HEROES.map(h => [h.k, G.parseDeck(W.DECKS[h.k])]))});
const picks = k => { const o = opts(), h = o.heroes[k];
  return B.defaultPicks(B.gearSlots(o.decks[k].gear.map(e => C.resolveEntry(o.db, e, (h.code || "").slice(0, 3))))); };
const slim = a => a && a.rv ? {...a, rv: a.rv.map(r => ({...r, card: C.slimCard(r.card, DB)}))} : a;
const fat = a => a && a.rv ? {...a, rv: a.rv.map(r => ({...r, card: C.fatCard(r.card, DB)}))} : a;

function negotiate(keys){
  const a = L.throwSeal(0, 0, "paper", seeded(3)), b = L.throwSeal(1, 0, "rock", seeded(4));
  const bx = L.sideboard(0, picks(keys[0]), {}, seeded(5)), by = L.sideboard(1, picks(keys[1]), {}, seeded(6));
  let s = L.newLobby({lean: true});
  const msgs = [L.hello(0, "b", true), L.hello(1, "b", true), L.hero(0, keys[0]), L.hero(1, keys[1]),
    a.seal, b.seal, a.open, b.open, L.seating(0, "first"), bx.seal, by.seal, bx.open, by.open];
  for(const m of msgs) s = L.reduce(s, m).state;
  const d0 = L.deckCommitMsg(seeded(21), 0, s.boards[0]), d1 = L.deckCommitMsg(seeded(22), 1, s.boards[1]);
  const sc = L.seedCommitMsg(seeded(9), 0);
  for(const m of [d0.msg, d1.msg, sc.msg, L.seedAnswer(seeded(31)), L.seedReveal(sc.seedH, 0)]){
    const r = L.reduce(s, m); assert.equal(r.error, null, m.t); s = r.state; }
  assert.equal(L.stepOf(s), "ready");
  return {s, deckSeeds: [d0.deckSeed, d1.deckSeed]};
}
const deal = spec => { const m = B.buildMatch(spec, opts());
  return J.newMatch({builds: m.builds, names: m.names, heroKeys: m.heroKeys, first: m.first, seed: m.seed}); };
/* the auditor's whole game, as a phone builds it once both seeds are open */
const truthOf = (lob, deckSeeds) => ({...deal(L.matchSpec(lob, {deckSeeds})), lean: true});
const audit = (lob, deckSeeds, log, mine) => N.auditLean({truth: truthOf(lob, deckSeeds), log, reduce: J.reduce, common: V.common,
  leanCopy: V.leanCopy, hash: Wr.hash, level: V.level, unpack: fat, mine});

/* play a lean game through two real sessions; the truth (whole) steps beside them only to pick each move */
function play(keys, o){
  o = o || {};
  const {s: lob, deckSeeds} = negotiate(keys);
  let truth = truthOf(lob, deckSeeds);
  const lb = N.loopback(), ends = [lb.a, lb.b];
  const ss = [0, 1].map(seat => N.createSession({seat, host: seat === 0, lean: true,
    state: V.leanCopy(deal(L.matchSpec(lob, {seat, deckSeed: deckSeeds[seat]})), seat),
    reduce: J.reduce, legal: J.legal, seal: J.seal, stamp: (o.stamp && o.stamp[seat]) || J.ownReveals, common: V.common,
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

test("lean audit: an honest game, both decks opened, audits clean from BOTH seats (their own copies included)", () => {
  const {lob, deckSeeds, ss, truth} = play(["kayo", "dash"]);
  assert.ok(truth.over, "the self-play finished");
  assert.equal(ss[1].status(), "ready");
  /* the lobby takes each seat's reveal only if it opens that seat's commitment */
  let s = lob;
  assert.match(L.reduce(s, L.deckReveal(0, deckSeeds[1])).error.why, /does not open/);
  for(const seat of [0, 1]){ const r = L.reduce(s, L.deckReveal(seat, deckSeeds[seat])); assert.equal(r.error, null); s = r.state; }
  assert.ok(L.reduce(s, L.deckReveal(1, deckSeeds[1])).error.dup);
  assert.deepEqual(s.deckRs, deckSeeds);
  for(const seat of [0, 1]){
    const r = audit(s, s.deckRs, ss[seat].log(), {seat, state: ss[seat].state()});
    assert.equal(r.ok, true, "seat " + seat + ": " + r.why + " at " + r.at);
    assert.equal(r.steps, ss[0].log().length);
    assert.equal(Wr.hash(r.truth), Wr.hash(truth));
  }
  /* sabotage: a log cut short, a forged hash, a skipped commit, a wrong seed */
  const log = ss[0].log();
  assert.match(audit(s, deckSeeds, log.slice(0, -1)).why, /stops before/);
  const k = Math.floor(log.length / 2);
  const forged = log.map((c, i) => i === k ? {...c, h: "0".repeat(64)} : c);
  assert.deepEqual([audit(s, deckSeeds, forged).ok, audit(s, deckSeeds, forged).at], [false, log[k].seq]);
  assert.match(audit(s, deckSeeds, log.filter((c, i) => i !== k)).why, /skips/);
  assert.equal(L.matchSpec(s, {deckSeeds: [deckSeeds[1], deckSeeds[0]]}), null, "a swapped seed opens nothing");
  /* the auditing phone's own copy is checked too */
  const other = ss[1].state();
  assert.match(audit(s, deckSeeds, log, {seat: 0, state: other}).why, /own copy/);
});

test("lean audit: a FALSE REVEAL (the guest names a card it did not turn over) passes the host's copy and fails the audit at that commit", () => {
  let lied = null;
  /* the guest's stamp: the first card it reveals from its hand is reported as another card of its deck, same uid */
  const liar = (st, a, seat) => J.ownReveals(st, a, seat).map(r => {
    if(lied || r.owner !== seat || r.zone !== "hand") return r;
    const alt = (st.sides[seat].deck || []).find(c => c && c.name !== r.card.name);
    if(!alt) return r;
    lied = {name: r.card.name, as: alt.name};
    return {...r, card: {...alt, uid: r.card.uid}};
  });
  const {lob, deckSeeds, ss} = play(["kayo", "dash"], {stamp: [null, liar], max: 600, until: ss => lied && ss[1].status() !== "ready"});
  assert.ok(lied, "the guest revealed a card from its hand");
  const log = ss[0].log();
  assert.ok(log.length > 0);
  const r = audit(lob, deckSeeds, log);
  assert.equal(r.ok, false);
  assert.match(r.why, /parts from what both copies agreed|rules refuse/);
  assert.equal(log.find(c => c.seq === r.at).seat, 1, "the commit that fails is the liar's");
});

/* ---- M13 S5: THE RECORD and the dispute replayer (lobby.js `leanRecord`/`recordSpec`, net.js `auditRecord`) ---- */
const zlib = require("zlib");
const opened = (lob, deckSeeds) => { let s = lob;
  for(const seat of [0, 1]){ const r = L.reduce(s, L.deckReveal(seat, deckSeeds[seat])); assert.equal(r.error, null); s = r.state; }
  return s; };
const replay = rec => N.auditRecord(rec, {L, deal: spec => deal(spec), reduce: J.reduce, common: V.common, leanCopy: V.leanCopy, hash: Wr.hash});

test("lean record: both phones write the SAME record, under 1 KB gzipped, and the dispute replayer passes it", () => {
  const {lob, deckSeeds, ss, truth} = play(["viserai", "prism"]);
  assert.ok(truth.over);
  const s = opened(lob, deckSeeds);
  assert.equal(L.leanRecord(lob, ss[0].log()), null, "no record before both decks are open");
  const recs = [0, 1].map(seat => L.leanRecord(s, ss[seat].log(), {match: "m1"}));
  assert.equal(JSON.stringify(recs[0]), JSON.stringify(recs[1]), "two honest phones send byte-equal records");
  const rec = recs[0];
  assert.equal(rec.log.length, ss[0].log().length);
  assert.ok(rec.log.every(x => !("rv" in x[1])), "revealed cards stay out of the record");
  const bytes = zlib.gzipSync(JSON.stringify(rec)).length;
  /* measured v7.85: ~1.0 KB (SERVER-LEAN.md "The record, measured"); the ceiling catches a blow-up, not a byte */
  assert.ok(bytes < 1536, "the record is " + bytes + " bytes gzipped");
  const r = replay(JSON.parse(JSON.stringify(rec)));
  assert.equal(r.ok, true, r.why);
  assert.equal(r.steps, rec.log.length);
  assert.equal(Wr.hash(r.truth), Wr.hash(truth));
  /* sabotage: a wrong chain, a cut log, a changed action, a swapped deck seed, a forged board, garbage */
  assert.match(replay({...rec, chain: "0".repeat(32)}).why, /chain/);
  assert.match(replay({...rec, log: rec.log.slice(0, -1)}).why, /stops before|chain/);
  const k = rec.log.findIndex(x => x[1].t === "defend");
  assert.ok(k >= 0);
  const bent = replay({...rec, log: rec.log.map((x, i) => i === k ? [x[0], {t: "pass"}] : x)});
  assert.equal(bent.ok, false);
  assert.match(replay({...rec, deckRs: [rec.deckRs[1], rec.deckRs[0]]}).why, /does not rebuild/);
  assert.match(replay({...rec, boards: [{gearIdx: [], cuts: {"0": 1}}, rec.boards[1]]}).why, /does not rebuild/);
  for(const junk of [null, {}, {...rec, rec: 2}, {...rec, log: [[2, {t: "pass"}]]}, {...rec, log: [["x"]]}, {...rec, heroes: ["kayo"]}])
    assert.equal(replay(junk).ok, false);
});

test("lean record: a chain the true game cannot reach (one commit's agreed hash bent — what two copies that both believed a false reveal would send) fails the replay", () => {
  /* A false reveal that crosses the wire diverges or stalls the liar's own honest session (measured v7.85 on four matchups);
     a modded client that also fools itself would hand over a chain built on the lie. The chain covers EVERY commit's hash. */
  const {lob, deckSeeds, ss, truth} = play(["gravy", "fai"]);
  assert.ok(truth.over);
  const s = opened(lob, deckSeeds), log = ss[0].log(), k = Math.floor(log.length / 3);
  assert.equal(replay(L.leanRecord(s, log)).ok, true);
  const bent = L.leanRecord(s, log.map((c, i) => i === k ? {...c, h: "f".repeat(16)} : c));
  assert.notEqual(bent.chain, L.leanRecord(s, log).chain);
  assert.match(replay(bent).why, /chain/);
  /* the server's own copy of the commitments anchors the record */
  const rec = L.leanRecord(s, log), commits = {seedC: s.seedC, deckCs: s.deckCs.slice()};
  const rp = (r, c) => N.auditRecord(r, {L, deal: spec => deal(spec), reduce: J.reduce, common: V.common, leanCopy: V.leanCopy, hash: Wr.hash, commits: c});
  assert.equal(rp(rec, commits).ok, true);
  assert.match(rp(rec, {...commits, deckCs: [commits.deckCs[1], commits.deckCs[0]]}).why, /commitments/);
});
