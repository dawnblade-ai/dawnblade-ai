/* T5a (docs/TUTORIAL.md §7): the post-game review. A tutorial game's own record is dealt again and replayed; at each real choice
   the player made, the Coach's call (DawnSparring.explain, Sharp) is asked, and the review lists the turns where the two parted.
   Held here: a player who IS the Sharp line is never told they differed; a player who is not is told, with both moves real,
   the hands at that moment exactly the replayed state's, and the three turns picked by how often they parted (earlier on a tie).
   T5b: each differing choice priced by the search's own numbers (DawnSparring.costOf); the turns ranked by what they cost. */
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const R = require("../tools/reports.js");
const RV = require("../ui/review.js");

const env = R.pageEnv();
env.DawnUISession = require("../ui/session.js");
const J = env.DawnJudge, SP = env.DawnSparring;
const page = g => SP.explain(g, 0, {search: true});

/* a whole game, seat 1 Sharp, seat 0 Sharp or Steady (the "player"), driven the way local.js drives one: whoever the judge waits on */
function record(hero, seed, sharp0){
  let g = env.DawnUISession.deal({hero, foe: hero, seed, first: 0, askPitch: false, board: null}, env).state;
  const actions = [];
  for(let n = 0; !g.over && n < 3000; n++){
    const s = J.waitingOn(g);
    if(s == null) break;
    const a = SP.act(g, s, {search: s === 1 || sharp0});
    const out = J.reduce(g, a, s);
    assert.ok(!out.error, "the policy was refused: " + out.error);
    actions.push({s, a}); g = out.state;
  }
  assert.ok(g.over, hero + " " + seed + ": the game ended");
  return {hero, foe: hero, seed, first: 0, askPitch: false, board: null, actions};
}
const steady = record("kayo", "7", false);

test("a move said two ways is the same move: the board leaves out a play from the hand and an attack at the hero", () => {
  assert.ok(RV.same({t: "play", uid: 3, from: "hand", target: "hero"}, {t: "play", uid: 3}));
  assert.ok(RV.same({t: "play", uid: 3, from: "hand"}, {from: "hand", uid: 3, t: "play"}));
  assert.ok(!RV.same({t: "play", uid: 3}, {t: "play", uid: 4}));
  assert.ok(!RV.same({t: "play", uid: 3}, {t: "play", uid: 3, from: "arsenal"}));
  assert.ok(!RV.same({t: "defend", uid: 9}, {t: "pass"}));
  assert.ok(!RV.same(null, {t: "pass"}));
});

test("the choices are the player's own real ones: seat 0, the move theirs, no cost being paid, more than one move legal", () => {
  const ms = RV.moments(steady, env);
  assert.ok(ms.length >= 10, "a whole game holds real choices (" + ms.length + ")");
  for(const m of ms){
    assert.strictEqual(steady.actions[m.i].s, 0);
    assert.strictEqual(J.waitingOn(m.state), 0);
    assert.ok(!J.pendingOf(m.state), "no choice is counted while a cost is being paid");
    assert.ok(J.moves(m.state, 0).length > 1);
    assert.strictEqual(m.you, steady.actions[m.i].a);
  }
});

test("a player who plays the Sharp line is never told they differed", async () => {
  const sharp = record("dorinthea", "11", true);
  const r = await RV.scan(sharp, env, {ask: page}).done;
  assert.ok(r.moments >= 10, "choices were asked (" + r.moments + ")");
  assert.strictEqual(r.diffs.length, 0, JSON.stringify(r.diffs[0] || null).slice(0, 300));
});

test("a player who does not is told where, in words, with both moves real and both hands as they stood", async () => {
  const r = await RV.scan(steady, env, {ask: page}).done;
  assert.ok(r.diffs.length > 0, "Steady parts from Sharp somewhere in a whole game");
  const ms = RV.moments(steady, env), at = Object.fromEntries(ms.map(m => [m.i, m]));
  for(const d of r.diffs){
    const m = at[d.i];
    assert.ok(m, "a difference sits on a counted choice");
    assert.ok(!RV.same(d.acts.you, d.acts.coach), "the two moves differ");
    assert.strictEqual(d.acts.you, steady.actions[d.i].a, "the player's move is the record's");
    assert.strictEqual(J.legal(m.state, d.acts.coach, 0), null, "the coach's move was legal there");
    assert.strictEqual(d.turn, m.state.turn);
    assert.ok(typeof d.you === "string" && d.you.length > 2 && typeof d.coach === "string" && d.coach.length > 2, "both said in words");
    assert.ok(!/uid|undefined|null|\{/.test(d.you + d.coach + (d.why || "")), "no identifiers in player text: " + d.you + " / " + d.coach);
    for(const s of [0, 1]) assert.deepStrictEqual(d.hands[s].map(c => c.name), m.state.sides[s].hand.map(c => c.name), "seat " + s + "'s hand");
  }
});

test("with no price, the three turns: most often apart first, the earlier on a tie, then shown in the order played", () => {
  const D = (turn, n) => Array.from({length: n}, (_, k) => ({turn, k}));
  const got = RV.pick([...D(2, 1), ...D(5, 3), ...D(7, 1), ...D(9, 2), ...D(11, 1)]);
  assert.deepStrictEqual(got.map(t => t.turn), [2, 5, 9]);
  assert.deepStrictEqual(got.map(t => t.count), [1, 3, 2]);
  assert.strictEqual(got[1].top.k, 0, "a turn with no price shows its first difference");
  assert.strictEqual(RV.pick([]).length, 0);
  assert.strictEqual(RV.pick(D(4, 2)).length, 1);
});

test("a game that cannot be replayed is said, never half-reviewed", async () => {
  const bad = {...steady, actions: steady.actions.slice(0, 5).concat([{s: 0, a: {t: "play", uid: 99999}}])};
  await assert.rejects(RV.scan(bad, env, {ask: page}).done, /could not be replayed/);
});

/* T5b: THE PRICE. A defender declared once the wall already stops the whole attack stops nothing and spends a card: the known-bad
   move. Bravo (seed 1) and Dorinthea (seed 3), the foe first, played by the rules: at each of the first three defend steps where
   the player's hand can over-block, the wall is built (largest defence first) until it stops the whole attack, then one more
   hand card is the waste and passing is the call. The search is a reckoning over masked deals, not an oracle: a block can
   trip something (a defence bonus, a pump answered), so one wall may rate it even; across walls it must cost. */
function wasteBlocks(){
  const out = [];
  for(const [hero, seed] of [["bravo", "1"], ["dorinthea", "3"]]){
    let g = env.DawnUISession.deal({hero, foe: hero, seed, first: 1, askPitch: false, board: null}, env).state, found = 0;
    for(let n = 0; n < 3000 && !g.over && found < 3; n++){
      const s = J.waitingOn(g);
      if(s == null) break;
      if(s === 0 && g.pend && SP.wallOf(g.sides[0]) === 0 && J.moves(g, 0).some(m => m.t === "defend")){
        let h = g, k = 0;
        const hs = h.sides[0].hand.filter(c => (c.def | 0) > 0).sort((a, b) => (b.def | 0) - (a.def | 0) || a.uid - b.uid).map(c => c.uid);
        while(k < hs.length && SP.wallOf(h.sides[0]) < h.pend.total){
          h = J.reduce(h, {t: "defend", uid: hs[k++]}, 0).state;
          while(J.waitingOn(h) === 1) h = J.reduce(h, SP.act(h, 1, {search: false}), 1).state;   /* the attacker passes back */
        }
        if(k < hs.length && J.waitingOn(h) === 0 && SP.wallOf(h.sides[0]) >= h.pend.total){
          const waste = {t: "defend", uid: hs[k]}, stop = {t: "pass"};
          out.push({g: h, waste, stop, c: SP.costOf(h, 0, stop, waste)}); found++;
        }
      }
      g = J.reduce(g, SP.act(g, s, {search: false}), s).state;
    }
  }
  assert.ok(out.length >= 4, "walls to over-block (" + out.length + ")");
  return out;
}
const walls = wasteBlocks();
const worst = walls.reduce((m, w) => (w.c && (!m.c || w.c.gap > m.c.gap)) ? w : m, walls[0]);

test("what a choice cost: a block that stops nothing is priced as a loss across walls, a card's worth or more somewhere", () => {
  for(const w of walls){
    assert.strictEqual(J.legal(w.g, w.waste, 0), null); assert.strictEqual(J.legal(w.g, w.stop, 0), null);
    assert.ok(w.c && w.c.at === "block" && w.c.deals === SP.LA.priceK, "priced at a block: " + JSON.stringify(w.c));
  }
  const mean = walls.reduce((t, w) => t + w.c.gap, 0) / walls.length;
  assert.ok(mean > 0.5, "over-blocking costs on the whole (mean " + mean + " over " + walls.length + ")");
  assert.ok(worst.c.gap >= 1.5, "somewhere it costs a card's worth or more (" + worst.c.gap + ")");
  const {g, waste, stop, c} = worst;
  assert.strictEqual(SP.costOf(g, 0, stop, stop).gap, 0, "one move against itself");
  assert.strictEqual(SP.costOf(g, 0, waste, stop).gap, -c.gap, "the price is a difference, signed");
  assert.strictEqual(SP.costOf(g, 0, stop, {t: "play", uid: 99999}), null, "an illegal move has no price");
  assert.strictEqual(SP.costOf(g, 1, stop, stop), null, "not this seat's decision: no price");
});

test("the price reads only what the player could see: the foe's hand and both decks may be anything", () => {
  const {g, waste, stop, c} = worst;
  const h = JSON.parse(JSON.stringify(g)), f = h.sides[1];
  f.hand = f.hand.map((x, k) => Object.assign({}, f.deck[k] || x, {uid: x.uid}));
  f.deck.reverse(); h.sides[0].deck.reverse();
  assert.deepStrictEqual(SP.costOf(h, 0, stop, waste), c);
});

test("the turns ranked by what they cost: one costly choice outranks three near ties; the costliest is the one shown", () => {
  const bad = worst.c, tie = {gap: 0.3, d: {dealt: 0, taken: 0, cards: 0, board: 0.3}, at: "own"};
  const diffs = [{turn: 1, k: 0, cost: null}, {turn: 1, k: 1, cost: bad}, ...[0, 1, 2].map(k => ({turn: 3, k, cost: tie})),
    {turn: 5, k: 0, cost: {gap: -4, d: {}, at: "own"}}, {turn: 5, k: 1, cost: {gap: 1, d: {dealt: 1}, at: "own"}}];
  const got = RV.pick(diffs, 2);
  assert.deepStrictEqual(got.map(t => t.turn), [1, 5], "the costly turns, not the three near ties; a choice the search rated for the player does not pay for another");
  assert.strictEqual(got[0].top.k, 1, "the costly turn shows its costly choice");
  assert.strictEqual(RV.pick(diffs, 1)[0].turn, 1, "the one costly choice comes first");
  const w = RV.costWords(bad);
  assert.ok(/^By the Coach's reckoning, its call comes out ahead by the end of your next turn: about \d/.test(w), w);
  assert.ok(!/uid|undefined|null|NaN|\{/.test(w), w);
  assert.strictEqual(RV.costWords({gap: 3, d: {dealt: -1.2, taken: 0.4, cards: 2, board: 0}, at: "own"}),
    "By the Coach's reckoning, its call comes out ahead by the end of the turn: about 2 cards up on your opponent, at the price of about 1 less damage dealt.", "each term said, gains first, a term under a half left out");
  /* J113 (Gemini NEWBIE, v8.70): "about" before a number only; the board is said plainly */
  assert.strictEqual(RV.costWords({gap: 5, d: {dealt: -4, taken: -9, cards: -1, board: -2}, at: "own"}),
    "By the Coach's reckoning, its call comes out ahead by the end of the turn: about 9 less damage taken, at the price of about 4 less damage dealt, about 1 card down on your opponent and a weaker board.");
  assert.strictEqual(RV.costWords({gap: 2, d: {dealt: 4, board: 1}, at: "own"}),
    "By the Coach's reckoning, its call comes out ahead by the end of the turn: about 4 more damage dealt and a stronger board.");
  /* J122 (Gemini REGULAR, v8.73): Azalea vs Kayo, seed 4: "a stronger board" was a line that burned Bracers for debuffs.
     Sabotaged: `rest` read as `d.board` says "a stronger board" again. */
  assert.strictEqual(RV.costWords({gap: 2, d: {dealt: 2, cards: -1, board: 1, made: 2, spent: 1}, at: "own"}),
    "By the Coach's reckoning, its call comes out ahead by the end of the turn: about 2 more damage dealt and more debuffs on your opponent, at the price of about 1 card down on your opponent and about 1 more piece of your equipment spent.");
  assert.strictEqual(RV.costWords({gap: 2, d: {dealt: 0, cards: 0, board: 2, made: 0, spent: -2}, at: "own"}),
    "By the Coach's reckoning, its call comes out ahead by the end of the turn: about 2 more pieces of your equipment kept.");
  assert.strictEqual(RV.costWords({gap: 1000, d: {}, at: "block", over: "win"}), "By the Coach's reckoning, its call wins the game from here, by the end of your next turn.");
  /* J62 #2: a block that only survives (the player's move loses) is not a call that wins */
  assert.strictEqual(RV.costWords({gap: 1000, d: {}, at: "block", over: "survive"}), "By the Coach's reckoning, your move loses the game from here and its call does not, by the end of your next turn.");
  assert.strictEqual(RV.costWords({gap: 0.4, d: {board: 0.4}, at: "own"}), null, "a lead too small to say is not said");
  assert.strictEqual(RV.costWords({gap: 0, d: {}, at: "own"}), null, "no lead, no words");
  assert.strictEqual(RV.costWords(null), null);
});

test("two copies of one card, said alike, are told apart by colour", async () => {
  const ms = RV.moments(steady, env);
  const m = ms.find(x => x.you.t === "play" && (x.you.from || "hand") === "hand" && x.state.sides[0].hand.some(c => c.uid !== x.you.uid && (c.pitch | 0) !== (x.state.sides[0].hand.find(h => h.uid === x.you.uid) || {}).pitch));
  assert.ok(m, "a play from a hand that holds another colour");
  const other = m.state.sides[0].hand.find(c => c.uid !== m.you.uid && (c.pitch | 0) !== (m.state.sides[0].hand.find(h => h.uid === m.you.uid) || {}).pitch);
  const said = SP.moveLine(m.state, 0, m.you);
  const r = await RV.scan(steady, env, {ask: (g, you) => you === m.you ? {action: {t: "play", uid: other.uid}, line: said, cost: null} : {action: you, cost: null}}).done;
  assert.strictEqual(r.diffs.length, 1);
  assert.notStrictEqual(r.diffs[0].you, r.diffs[0].coach);
  assert.ok(/\((red|yellow|blue)\)$/.test(r.diffs[0].you) && /\((red|yellow|blue)\)$/.test(r.diffs[0].coach), r.diffs[0].you + " / " + r.diffs[0].coach);
});

test("a whole game's differences each carry the search's price where the search decides, and nothing it could not price", async () => {
  const r = await RV.scan(steady, env, {ask: page}).done;
  const priced = r.diffs.filter(d => d.cost);
  assert.ok(priced.length > 0, "Steady's differences are priced");
  for(const d of priced) assert.ok(typeof d.cost.gap === "number" && isFinite(d.cost.gap) && (d.cost.at === "own" || d.cost.at === "block"));
  for(const d of r.diffs) assert.notStrictEqual(d.you, d.coach, "the two moves never read the same");
});

test("J86, J87 (v8.66): a gear's ability said two ways, and two copies of one card in the hand, are one choice; other cards stay apart", () => {
  const card = (uid, name, pitch) => ({uid, name, pitch});
  const g = {sides: [{hand: [card(22, "Stroke of Foresight", 1), card(32, "Stroke of Foresight", 1), card(40, "Stroke of Foresight", 3)], arsenal: card(50, "Stroke of Foresight", 1)}, {}]};
  assert.ok(RV.sameIn(g, {t: "activate", uid: "gp52"}, {t: "activate", uid: 52}), "the page's gp52 and the AI's 52 are one activation");
  assert.ok(!RV.sameIn(g, {t: "activate", uid: "gp52"}, {t: "activate", uid: 53}));
  assert.ok(RV.sameIn(g, {t: "defend", uid: 32}, {t: "defend", uid: 22}), "two red copies in the hand: one block");
  assert.ok(!RV.sameIn(g, {t: "defend", uid: 32}, {t: "defend", uid: 40}), "a red and a blue copy stay apart");
  assert.ok(!RV.sameIn(g, {t: "play", uid: 22}, {t: "play", uid: 50, from: "arsenal"}), "the hand and the arsenal stay apart");
  assert.ok(!RV.sameIn(g, {t: "defend", uid: 22}, {t: "pass"}));
});

test("J89 (v8.66): a pass while the player may block reads \"Don't block\"; a pass anywhere else stays \"Pass\"", () => {
  const ms = RV.moments(steady, env);
  const blockAt = ms.find(m => (J.moves(m.state, 0) || []).some(a => a.t === "defend"));
  const elsewhere = ms.find(m => m.mine && !(J.moves(m.state, 0) || []).some(a => a.t === "defend"));
  assert.ok(blockAt && elsewhere, "the record holds both kinds of moment");
  assert.match(RV.passWords(env, blockAt.state, {t: "pass"}, "Pass"), /^Don't block/);
  assert.equal(RV.passWords(env, elsewhere.state, {t: "pass"}, "Pass"), "Pass");
  assert.equal(RV.passWords(env, blockAt.state, {t: "defend", uid: 1}, "Block with X"), "Block with X");
});

test("J93 (v8.67): a concede is never a choice the Review prices; the moves before it still are", () => {
  /* the steady game cut at its 40th own move, then the player concedes there */
  const cut = [];
  let mine = 0;
  for(const x of steady.actions){ if(x.s === 0 && ++mine > 40) break; cut.push(x); }
  const rec = {...steady, actions: cut.concat([{s: 0, a: {t: "concede"}}])};
  const ms = RV.moments(rec, env);
  assert.ok(ms.length > 0, "the moves before the concede are still choices");
  assert.ok(ms.every(m => m.you.t !== "concede"), "the concede is not one of the player's choices");
  assert.strictEqual(ms[ms.length - 1].i < rec.actions.length - 1, true);
});

/* J104 (Gemini, v8.67): "You made 1 choices; 1 of them were not the Coach's call." Counted in grammar now.
   Sabotaged: `moments === 1 ? " choice"` turned to `" choices"` fails the first line. */
test("J104: the Review's lead line counts in grammar", () => {
  assert.equal(RV.leadWords(1, 1), "You made 1 choice; it was not the Coach's call.");
  assert.equal(RV.leadWords(1, 0), "You made 1 choice, and it was the Coach's call.");
  assert.equal(RV.leadWords(5, 1), "You matched the Coach on 4 of your 5 choices.");
  assert.equal(RV.leadWords(5, 3), "You matched the Coach on 2 of your 5 choices.");   /* J185: what went right leads */
  assert.equal(RV.leadWords(5, 5), "You made 5 choices; none of them matched the Coach's call.");
  assert.equal(RV.leadWords(4, 0), "You made 4 choices, and every one was the Coach's call.");
  assert.equal(RV.leadWords(0, 0), "No choices were made in this game.");   /* J107 */
});

/* J103 (Gemini, v8.67): `laBoard` told the player the card they play "stays on your board" — said of Bare Fangs, an
   attack. The board term is the LINE's board after the turn, so the words say that and never claim the card stays. */
test("J103: the board reason never claims the played card stays on the board", () => {
  const SP = require("../engine/sparring.js");
  const w = (SP.CALL_WHY || {}).laBoard;
  assert.ok(w, "laBoard has words");
  assert.doesNotMatch(w, /stays on your board/);
  assert.match(w, /board stronger/);
});
