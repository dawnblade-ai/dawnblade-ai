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

const {seeded, opts, picks, slim, fat, negotiate, deal, truthOf, audit, play} = require("./helpers/leanplay.js");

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
  for(const junk of [null, {}, {...rec, rec: 1}, {...rec, rules: null}, {...rec, rules: {...rec.rules, extra: 1}}, {...rec, rules: {...rec.rules, life: 11}}, {...rec, pks: [null]}, {...rec, pks: ["short", null]}, {...rec, log: [[2, {t: "pass"}]]}, {...rec, log: [["x"]]}, {...rec, heroes: ["kayo"]}])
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
  assert.equal(rp(rec, {...commits, pks: s.pks}).ok, true);
  assert.match(rp(rec, {...commits, pks: [s.pks[1], s.pks[0]]}).why, /keys/);
});

test("lean record: the card each hero chose to start with is in the record, and the replay deals it (J473)", () => {
  const n = negotiate(["dash", "fai"], {starts: [3, -1]}), s = opened(n.s, n.deckSeeds), rec = L.leanRecord(s, []);
  assert.deepEqual(rec.boards.map(b => b.start), [3, -1]);
  const g = deal(L.recordSpec(JSON.parse(JSON.stringify(rec))));
  assert.deepEqual(g.sides[0].board.map(b => b.card.name), ["Hyper Driver"]); assert.deepEqual(g.sides[1].grave, []);
  for(const start of [0, -1, undefined]) assert.equal(L.recordSpec({...rec, boards: [{...rec.boards[0], start}, rec.boards[1]]}), null, "a record that says start " + start);
});

/* v9.91: a cost that is asked before the ability goes on the stack keeps the player's action on the board (`pending.act`), and with it kept the cards the step had turned over.
   Both phones hashed them; a record drops them, so the server's replay of an honest game (one in ten is drawn) could not reach the same chain, and the game counted for nobody. */
test("the whole game holds every card: naming one that a step turns over changes nothing in it, whatever the step leaves open", () => {
  const kept = {}; let steps = 0;
  for(const ks of [["bravo", "arakni"], ["dorinthea", "boltyn"], ["gravy", "iyslander"], ["iyslander", "viserai"]]){
    const {s: lob, deckSeeds} = negotiate(ks); let g = truthOf(lob, deckSeeds);
    for(let n = 0; n < 900 && !g.over; n++){
      const seat = J.waitingOn(g), a = SP.act(g, seat, {search: false}); if(!a || J.legal(g, a, seat)) break;
      const d = g.sides[1 - seat].deck, rv = d.length ? [{owner: 1 - seat, zone: "deck", i: d.length - 1, card: d[d.length - 1]}] : [];
      const r = J.reduce(g, a, seat), q = J.reduce(g, {...a, rv}, seat); assert.equal(q.error, null, ks + " " + n + ": " + q.error);
      assert.equal(Wr.hash(q.state), Wr.hash(r.state), ks + ", move " + (n + 1) + " " + JSON.stringify(a) + (q.state.pending ? ", asking for " + q.state.pending.kind : ""));
      g = r.state; steps++; if(g.pending && g.pending.act) kept[g.pending.kind] = (kept[g.pending.kind] || 0) + 1;
    }
  }
  assert.ok(steps > 1500 && Object.keys(kept).length >= 2, "the games reach such a cost: " + JSON.stringify([steps, kept]));
  /* and a card that is not where the step says is still refused */
  const {s: lob, deckSeeds} = negotiate(["kayo", "dash"]), g = truthOf(lob, deckSeeds), seat = J.waitingOn(g), a = SP.act(g, seat, {search: false});
  assert.match(J.reduce(g, {...a, rv: [{owner: 1 - seat, zone: "deck", i: 0, card: g.sides[1 - seat].deck[1]}]}, seat).error, /not at its slot/);
});
