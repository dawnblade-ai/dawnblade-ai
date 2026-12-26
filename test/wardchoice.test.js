/* WHICH WARD STOPS THE DAMAGE (J284, a player, v9.39): "Should I have been able to select my spectral shield with counters to survive and the
   other one to prevent the damage?" Yes (CR 6.5.1). An attack waits at its damage step (`judge.strike`), arcane and direct damage ride in the
   answer (`effects.js` "warded"), and nothing is asked that is not a choice. Every hit is driven through `judge.reduce`. */
const test = require("node:test"), assert = require("node:assert/strict");
const H = require("./helpers/judged.js"), J = H.J, P = require("../engine/parser.js"), W = require("../engine/wire.js"), V = require("../engine/view.js");
const INV = require("../engine/invariants.js"), PLAY = require("../tools/selfplay.js"), UI = require("../ui/sheets.js");
H.db();
const ent = (n, u) => ({uid: u, card: {...H.tok(n), uid: u}, sd: null, kind: "aura", spent: false});
const SH = "Spectral Shield", board = g => g.sides[1].board.map(b => b.uid);
const hit = (b, op, o) => H.fx(H.state({hp: 20}, {hp: 20, board: b, ...(o || {})}, {turn: 3, actor: 0}), (f, n) => n.promptQ && J.openPrompt(f.runOps(n, op, "Test Bolt")));
const answer = (g, uid) => { const p = g.prompt, i = p.cards.findIndex(c => c.uid === uid); assert.ok(i >= 0, uid + " is on the sheet");
  let r = J.reduce(g, {t: "promptSel", i}, p.side); assert.equal(r.error, null); r = J.reduce(r.state, {t: "promptConfirm"}, p.side); assert.equal(r.error, null); return r.state; };

test("the player keeps the shield with counters, or the other one: the answer decides", () => {
  const g = hit([ent(SH, "a"), ent(SH, "b")], [["arcane", 1]], {counters: {a: {pow: 3}}});
  assert.ok(g.prompt && g.prompt.ward, "asked"); assert.equal(g.prompt.side, 1, "the player being hit answers"); assert.equal(g.sides[1].hp, 20); assert.deepEqual(board(g), ["a", "b"], "nothing is spent before the answer");
  assert.deepEqual(g.prompt.cards.map(c => c.uid), ["b", "a"], "the plain one is listed first");
  assert.match(g.prompt.title, /^1 damage is coming\. Which one stops it\?$/);
  for(const [take, keep] of [["a", "b"], ["b", "a"]]){ const n = answer(g, take); assert.deepEqual(board(n), [keep]); assert.equal(n.sides[1].hp, 20); assert.ok(!n.prompt); }
});
test("no question where there is no choice: one ward, two alike, or damage that takes them all", () => {
  assert.ok(!hit([ent(SH, "a")], [["arcane", 1]]).prompt);
  const same = hit([ent(SH, "a"), ent(SH, "b")], [["arcane", 1]]); assert.ok(!same.prompt); assert.equal(same.sides[1].board.length, 1);
  const all = hit([ent(SH, "a"), ent(SH, "b")], [["arcane", 2]], {counters: {a: {pow: 3}}}); assert.ok(!all.prompt); assert.deepEqual(board(all), []); assert.equal(all.sides[1].hp, 20);
  assert.ok(!hit([ent(SH, "a"), ent(SH, "b")], [["loseLife", 1]], {counters: {a: {pow: 3}}}).prompt, "losing life is no damage");
});
/* CR 6.5.2 (verbatim): "...each player in clockwise order applies their active replacement effects of that type one-by-one until they do not
   control any more active replacement effects of that type" */
test("wards that are alike are one card on the sheet, with how many there are", () => {
  const g = hit([ent(SH, "a"), ent(SH, "b"), ent(SH, "c"), ent("Waxing Specter", "w")], [["arcane", 1]], {counters: {c: {pow: 2}}});
  assert.deepEqual(g.prompt.cards.map(c => c.uid).sort(), ["a", "c", "w"]); assert.equal(g.prompt.wards.find((x, i) => g.prompt.cards[i].uid === "a").same, 2);
  assert.ok(UI.model(g.prompt, {seat: 1}, {}).items.some(i => /1 OF 2/.test(i.sub.replace(/\u00a0/g, " ")))); assert.deepEqual(g.prompt.ward.only.map(String).sort(), ["a", "b", "c", "w"], "all of them can still stop this hit");
  const n = answer(g, "a"); assert.deepEqual(board(n), ["b", "c", "w"]);
});
test("damage left over asks again, one ward at a time (CR 6.5.2), and what no ward stops lands", () => {
  let g = hit([ent("Waxing Specter", "w"), ent(SH, "a"), ent("Waning Vengeance", "v")], [["dmg", 4]], {counters: {a: {pow: 1}}});
  const n = Object.fromEntries(P.wardBearers(g.sides[1]).map(x => [x.uid, x.ward])), total = n.w + n.a + n.v; assert.ok(total > 4, "fixture");
  assert.ok(g.prompt.ward); g = answer(g, "a"); assert.equal(g.prompt.ward.left, 4 - n.a, "asked again for what is left"); assert.equal(g.sides[1].hp, 20);
  assert.deepEqual(g.prompt.cards.map(c => c.uid).sort(), ["v", "w"]);
  g = answer(g, "v"); assert.ok(!g.prompt, "one ward left is no choice"); assert.equal(g.sides[1].hp, 20 - Math.max(0, 4 - total));
});
test("three hits at once are three questions, each on what the one before left", () => {
  let g = hit([ent(SH, "a"), ent(SH, "b"), ent(SH, "c")], [["arcane", 1], ["arcane", 1], ["arcane", 1], ["arcane", 1]], {counters: {a: {pow: 3}, b: {pow: 1}}});
  assert.equal(g.promptQ.length, 3, "the later hits wait their turn: dealt at once they would spend what the first is asking about");
  assert.equal(g.sides[1].hp, 20); g = answer(g, "a"); assert.equal(g.prompt.cards.length, 2); g = answer(g, "b");
  assert.ok(!g.prompt); assert.deepEqual(board(g), []); assert.equal(g.sides[1].hp, 19, "the fourth found no ward");
});
test("a shield made by the answer does not stop the damage that made it", () => {
  const w = ent("Waning Vengeance", "v"), blue = {...H.card("Waning Vengeance", 3), uid: "p"};
  const g = answer(hit([w, ent(SH, "a"), ent(SH, "b")], [["arcane", P.wardValue(w.card) + 1]], {pitch: [blue], counters: {a: {pow: 1}, b: {pow: 2}}, hist: {...H.side({}).hist, pitchBlue: 1}}), "v");
  assert.deepEqual((g.prompt ? g.prompt.cards.map(c => c.uid) : []).sort(), ["a", "b"]);
});
test("Arcane Barrier is asked after the wards, for what they left, and a rider on the hit waits for both", () => {
  const card = {...H.card("Path of Same Ends", 1), uid: "q"}, hood = {...H.card("Nullrune Hood", 0), uid: "nh"};
  const play = () => J.openPrompt(H.execute(H.state({hp: 20, res: 9, ap: 1, amp: 1, hand: [card]}, {hp: 20, board: [ent(SH, "a"), ent("Waxing Specter", "w")], gear: [hood], res: 1}, {turn: 3, actor: 0, turnPlayer: 0, phase: "action"}), card, "hand", 0, {}));
  const p = play(); assert.ok(p.prompt && p.prompt.ward && p.prompt.ward.left === 2); assert.ok(p.prompt.wayRider, "the go again waits on the hit");
  const s = answer(p, "a"); assert.equal(s.prompt, null, "one ward left stops the rest"); assert.equal(s.sides[1].hp, 20); assert.equal(s.pend.ga, false, "prevented is not dealt");
});
test("a rider still pays when the hit lands past the wards and the barrier", () => {
  const card = {...H.card("Path of Same Ends", 1), uid: "q"}, hood = {...H.card("Nullrune Hood", 0), uid: "nh"};
  /* two hits: the first asks, the second (the card's own) waits behind it, finds no ward, meets the barrier, and lands */
  let g = H.state({hp: 20, res: 9, ap: 1, hand: [card]}, {hp: 20, board: [ent(SH, "a"), ent(SH, "b")], counters: {a: {pow: 1}}, gear: [hood], res: 1}, {turn: 3, actor: 0, turnPlayer: 0, phase: "action"});
  g = H.fx(g, (f, n) => f.runOps(n, [["arcane", 1], ["arcane", 1]], "Test Bolt")); g = J.openPrompt(H.execute(g, card, "hand", 0, {}));
  assert.ok(g.prompt && g.prompt.ward); g = answer(g, "a");
  assert.equal(g.prompt && g.prompt.tag, "soak", "the wards are gone: the barrier is asked for the card's own point"); assert.ok(g.prompt.wayRider);
  g = J.reduce(g, {t: "promptConfirm"}, 1).state; assert.equal(g.sides[1].hp, 19); assert.equal(g.pend.ga, true, "it landed: go again");
});

/* AN ATTACK: a real game, walked by the computer to the first ward question of a damage step, once with each seat holding the wards */
function walk(h0, h1, want){
  for(let sd = 0; sd < 12; sd++){ let g = PLAY.match(h0, h1, "wc" + sd, sd % 2), prev = null; g = g.state || g;
    for(let i = 0; i < 1500 && !g.over; i++){ const s = J.waitingOn(g), r = J.reduce(g, PLAY.SP.act(g, s), s); assert.equal(r.error, null); prev = g; g = r.state;
      if(g.prompt && g.prompt.ward && g.prompt.ward.kind === "strike" && want(g, prev)) return {g, prev}; } }
  assert.fail("no such question in twelve games");
}
const seen = walk("enigma", "kayo", g => g.prompt.side === 0 && g.prompt.ward.left <= g.prompt.wards[1].ward && (g.sides[0].blockH.length || g.sides[0].blockG.length));
test("an attack waits at its damage step with nothing dealt, nothing worn and nobody free to move", () => {
  const {g, prev} = seen; assert.equal(g.step, "damage"); assert.equal(g.pend.wardHold, true); assert.equal(g.pend.dealt, undefined);
  for(const s of [0, 1]) for(const k of ["hp", "hand", "board", "gear", "grave", "blockH", "blockG"]) assert.deepEqual(g.sides[s][k], prev.sides[s][k], "seat " + s + " " + k);
  assert.deepEqual(INV.check(g), []); assert.equal(J.waitingOn(g), 0);
  assert.match(J.legal(g, {t: "pass"}, 1), /is answering/); assert.match(J.legal(g, {t: "promptConfirm"}, 0), /not answered yet/); assert.match(J.legal(g, {t: "promptSel", i: 0}, 1), /not addressed/);
});
test("the ward that is named goes, the others stay, and the step goes on", () => {
  const {g} = seen, uids = g.prompt.cards.map(c => c.uid), at = s => [...s.sides[0].board, ...s.sides[0].gear.filter(x => !x.destroyed)].map(x => x.uid);
  for(const u of uids.filter((x, i) => g.prompt.wards[i].ward >= g.prompt.ward.left)){ const n = answer(g, u);
    assert.ok(!at(n).includes(u), u + " is destroyed"); for(const k of uids) if(k !== u) assert.ok(at(n).includes(k), k + " stays");
    assert.equal(n.sides[0].hp, g.sides[0].hp, "all of it was stopped"); assert.ok(!(n.prompt && n.prompt.ward)); assert.deepEqual(INV.check(n), []);
    if(n.pend){ assert.equal(n.pend.dealt, 0); assert.equal(n.pend.wardHold, false); } }
});
test("the question crosses the wire whole, and both seats see it", () => {
  const {g} = seen, back = W.decode(JSON.parse(JSON.stringify(W.encode(g)))), one = answer(g, g.prompt.cards[1].uid), two = answer(back.game || back, g.prompt.cards[1].uid);
  assert.equal(W.hash(one), W.hash(two)); for(const s of [0, 1]) assert.deepEqual(V.view(g, s).prompt.cards.map(c => c.uid), g.prompt.cards.map(c => c.uid));
});
test("a seat with nobody in it, and a clock that ran out, give the order the engine always used", () => {
  const {g} = seen; for(const pick of [n => J.autoAnswer(n), n => J.defaultFor(n, 0)]){ let n = g; for(let i = 0; i < 2; i++){ const r = J.reduce(n, pick(n), 0); assert.equal(r.error, null); n = r.state; }
    const first = P.wardDefault(P.wardBearers(g.sides[0]), g.prompt.ward.left).uid; assert.equal(g.prompt.cards[0].uid, first); assert.ok(!n.sides[0].board.some(b => b.uid === first)); assert.ok(!(n.prompt && n.prompt.ward)); }
});
test("whoever counts a finished game hears the attack once", () => {
  const E = require("../engine/effects.js"), {g, prev} = seen, got = [];
  let n = null; E.EAR.fn = e => got.push(e); try { n = answer(g, g.prompt.cards[0].uid); } finally { E.EAR.fn = null; }
  assert.equal(got.filter(e => e.k === "atk").length, 1); assert.equal(got.filter(e => e.k === "stop").reduce((a, e) => a + e.n, 0), got.find(e => e.k === "atk").prevented);
  const quiet = []; E.EAR.fn = e => quiet.push(e); try { J.reduce(prev, PLAY.SP.act(prev, J.waitingOn(prev)), J.waitingOn(prev)); } finally { E.EAR.fn = null; }
  assert.deepEqual(quiet.filter(e => e.k === "atk" || e.k === "stop"), [], "the working thrown away says nothing");
});
test("the sheet says what each one stops and the counters that go with it", () => {
  const g = hit([ent(SH, "a"), ent(SH, "b"), ent("Waxing Specter", "w")], [["arcane", 1]], {counters: {a: {pow: 3}, w: {pow: 1}}});
  const m = UI.model(g.prompt, {seat: 1}, {}), sub = Object.fromEntries(m.items.map(i => [i.card.uid, i.sub.replace(/\u00a0/g, " ")]));
  assert.deepEqual(sub, {a: "STOPS 1 · 3 COUNTERS", b: "STOPS 1", w: "STOPS 1 · 1 COUNTER"}); assert.equal(m.primary.enabled, false); assert.equal(m.secondary, null, "ward is no 'you may'");
  assert.equal(UI.model(g.prompt, {seat: 0, names: ["A", "B"]}, {}).layout, "waiting", "the other seat waits");
});
test("the classic board is never asked: it cannot wait", () => {
  const src = require("fs").readFileSync(require("path").join(__dirname, "..", "index.html"), "utf8"); assert.ok(!/askWard/.test(src));
});
test("the books balance over a game that asks, also when the token that dealt the damage is gone before the answer", () => {
  globalThis.self = globalThis; const R = require("../tools/reports.js"), T = require("../ui/tally.js"), AG = require("../ui/again.js");
  const env = Object.assign(R.pageEnv(), {DawnUISession: require("../ui/session.js"), DawnUIAgain: AG}), rec = {hero: "enigma", foe: "azalea", seed: "bk0", first: 0, askPitch: false, board: null, actions: []};
  let g = env.DawnUIAgain.dealt(rec, env), self = 0;
  while(!g.over && rec.actions.length < 4000){ const s = J.waitingOn(g), a = PLAY.SP.act(g, s); rec.actions.push({s, a}); g = J.reduce(g, a, s).state; if(g.prompt && g.prompt.ward && g.prompt.ward.kind === "self") self++; }
  assert.ok(self, "fixture: a Bloodrot Pox asked"); const c = T.count(rec, env);
  [0, 1].forEach(s => { const q = c.seats[s], f = c.seats[1 - s]; assert.equal(q.sent, q.through + f.blocked + f.prevented + q.past + q.ally, "seat " + s); assert.equal(c.loose[s], 0); });
});
