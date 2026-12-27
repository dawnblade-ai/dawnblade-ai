/* LOOK BACK AFTER A FRIEND'S GAME (A6, v9.42; ui/tally.js, ui/session.js `story`, docs/HIDDEN-HANDS section 1). Each phone counts the game from the copy it played on, in which
   the other hand, deck and arsenal have no names. Held here over whole games through two real lean sessions: the two phones and the whole game count the same to the last
   figure, a card that only went from one hidden place to another is in nobody's count, seat 1 reads itself as "you", and nothing hidden is in what the page is given. */
const test = require("node:test"), assert = require("node:assert/strict");
globalThis.self = globalThis;
const R = require("../tools/reports.js"), S = require("../ui/session.js"), AG = require("../ui/again.js"), T = require("../ui/tally.js"), LP = require("./helpers/leanplay.js"), V = require("../engine/view.js"), L = require("../engine/lobby.js"), PL = require("../tools/selfplay.js");
const env = Object.assign(R.pageEnv(), {DawnUISession: S, DawnUIAgain: AG, DawnUITally: T, DawnJudge: PL.J});
const root = Object.assign(globalThis, {DawnUITally: T, DawnUIAgain: AG}), K = require("../ui/look.js"), M = require("../ui/moments.js");

/* briar's own mirror and fai / bravo put a known card face down into the arsenal; prism and enigma prevent; azalea looks at cards */
const GAMES = [["kayo", "dash"], ["briar", "briar"], ["fai", "bravo"], ["dorinthea", "prism"], ["arakni", "lyath"], ["azalea", "boltyn"]].map(keys => {
  const x = LP.play(keys); assert.ok(x.truth.over, keys + " ended");
  return {keys, x, acts: x.ss[1].log().map(c => ({s: c.seat, a: LP.fat(c.action)})), start: seat => V.leanCopy(LP.deal(L.matchSpec(x.lob, {seat, deckSeed: x.deckSeeds[seat]})), seat)};
});
/* everything the page draws from; the pictures, the choices and the last state are looked at by themselves */
const plain = c => JSON.parse(JSON.stringify({turns: c.turns, seats: c.seats, over: c.over, turn: c.turn, life: c.life, loose: c.loose, unnamed: c.unnamed, line: c.line, waits: c.waits}, (k, v) => k === "face" || k === "at" ? undefined : v));
const whole = g => T.count({actions: g.acts}, env, LP.truthOf(g.x.lob, g.x.deckSeeds)), own = (g, seat) => T.count({actions: g.acts}, env, g.start(seat));

test("each phone's own copy counts what the whole game counts, to the last figure", () => {
  let arsenal = 0;
  for(const g of GAMES){ const w = plain(whole(g)); assert.ok(w.seats[0].sent + w.seats[1].sent > 20, "a real game");
    for(const seat of [0, 1]) assert.deepEqual(plain(own(g, seat)), w, g.keys + " from seat " + seat);
    arsenal += g.acts.filter(x => x.a.t === "arsenal" && x.a.slot != null).length; }
  assert.ok(arsenal > 5, "cards went face down: " + arsenal);
});
test("seat 1 reads itself as you: every place that names a seat is turned, and twice is where it was", () => {
  const Q = c => { const r = plain(c); return r; };
  for(const g of GAMES){ const a = own(g, 0), b = T.mine(own(g, 1)), w = Q(whole(g));
    assert.deepEqual(Q(T.mine(b)), w); assert.deepEqual(Q(b).seats, [w.seats[1], w.seats[0]]); assert.deepEqual(b.life, [a.life[1], a.life[0]]);
    if(a.over.winner != null) assert.equal(b.over.winner, 1 - a.over.winner);
    b.turns.forEach((t, i) => { const o = a.turns[i]; assert.equal(t.who, 1 - o.who); assert.deepEqual(t.life, [o.life[1], o.life[0]]); assert.deepEqual([t.own, t.gained].map(x => x && x.slice().reverse()), [o.own, o.gained]);
      t.hits.forEach((h, j) => { assert.equal(h.by, 1 - o.hits[j].by); assert.equal(h.to, 1 - o.hits[j].to); (h.gifts || []).forEach((x, k) => assert.equal(x.by, 1 - o.hits[j].gifts[k].by)); }); });
    /* the moments are the same moments, told to the other one */
    const A = M.momentsOf(a, "X"), B = M.momentsOf(b, "X"); assert.deepEqual(B.map(m => [m.turn, m.k]), A.map(m => [m.turn, m.k])); B.forEach((m, i) => assert.equal(m.by, 1 - A[i].by)); }
});
test("what the other player kept to themself is not in it: no deck, no hand, and the page says whose it stays", () => {
  for(const g of GAMES) for(const seat of [0, 1]){
    let c = own(g, seat); if(seat) c = T.mine(c);
    const foe = c.end.sides[1], left = [0, 1].map(i => T.left(c.end, i, env));
    assert.equal(left[1], null, "their deck is not added up"); assert.ok(left[0] && left[0].cards === c.end.sides[0].deck.length, "yours is");
    const hidden = foe.deck.concat(foe.hand); hidden.forEach(h => { if(V.isPh(h)) assert.ok(!h.power && !h.img, "a card with no name has nothing on it"); });
    assert.ok(!foe.deck.length || foe.deck.some(V.isPh), "their deck has no names");
    c.seats.forEach(s => assert.ok(!s.rows.Something && !Object.keys(s.rows).some(n => /hidden|^\?/i.test(n)), Object.keys(s.rows).join()));
    const r = K.STATS.find(x => x.k === "left"); assert.equal(r.num(c.seats[1], left[1]), "–"); assert.match(r.say("Dash", left), /What was left in Dash's deck stays with Dash\.$/);
    c.turns.forEach(t => assert.equal(t.at, null, "no turn offers to be played again")); }
});
test("a rule left out is seen: the names a move brings with it, and a card that went face down", () => {
  const g = GAMES[5], blind = {...env, DawnJudge: {...env.DawnJudge, unreveal: s => s}}, w = plain(whole(g));
  assert.notDeepEqual(plain(T.count({actions: g.acts}, blind, g.start(0))), w);
  const open = {...env, DawnView: {...V, isPh: () => false}}; assert.notDeepEqual(plain(T.count({actions: g.acts}, open, g.start(0))), w);
});
