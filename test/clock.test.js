/* THE CLOCK (docs/MULTIPLAYER.md 2.1 to 2.5, step B1): the arithmetic, the default for every kind of question the game can
   ask, a seat that never answers in every hero's chair, both seats' views giving one allowance, one fold on both phones'
   logs, and LAST LIGHT. */
const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../tools/selfplay.js");
const K = require("../engine/clock.js");
const V = require("../engine/view.js");
const INV = require("../engine/invariants.js");
const LP = require("./helpers/leanplay.js");
const {J, SP, W} = S;
const T = K.T, KEYS = W.HEROES.map(h => h.k);
const plain = x => JSON.parse(JSON.stringify(x));
const deal = (a, b, seed, first) => S.match(a, b, seed, first);
const ask = g => ({...g, sides: g.sides.map(s => ({...s, askPitch: true}))});   /* two people's phones: both are asked their pitch order */

/* a small state the clock can read: only what `allow` and `waitingOn` look at */
const st = o => ({phase: "action", step: "layer", turn: 1, turnPlayer: 0, priority: 0, stack: [], chainOpen: false, ...o});
const answer = st({priority: 1});

test("the numbers are the design's", () => {
  assert.deepEqual([T.FREE, T.ROPE, T.CANDLE, T.CANDLES, T.CANDLE_TURNS, T.DEFAULTS, T.MATCH, T.LIGHT, T.LIGHT_ROPE],
    [2, {turn: 75, block: 45, other: 30}, 45, 2, 3, 3, 900, 30, 15]);
});

test("the allowance: your open turn, a block, everything else", () => {
  assert.equal(K.allow(st()), "turn");
  assert.equal(K.allow(st({chainOpen: true, step: "resolution"})), "other");
  assert.equal(K.allow(st({stack: [{}]})), "other");
  assert.equal(K.allow(st({priority: 1})), "other");
  assert.equal(K.allow(st({step: "defend", attacker: 0, priority: 1, pend: {}})), "block");
  assert.equal(K.allow(st({step: "defend", attacker: 0, priority: 0, pend: {}})), "other");
  assert.equal(K.allow(st({pending: {kind: "pay", seat: 0}})), "other");
  assert.equal(K.allow(st({over: {winner: 0}})), null);
});

test("two free seconds, then the rope, then two candles, then the default", () => {
  const c = K.openClock(st());
  assert.equal(K.seconds(c, 2999), 0);
  assert.equal(K.seconds(c, 3000), 1);
  assert.equal(K.look(c, 0).left, 75);
  assert.equal(K.look(c, 61000).burning, false);
  assert.equal(K.look(c, 62000).burning, true);
  assert.equal(K.look(c, 62000).left, 15);
  assert.equal(K.burn(c, 76999), null);
  assert.equal(K.burn(c, 77000), "candle");
  assert.deepEqual([K.look(c, 77000).left, K.look(c, 77000).candles], [45, 1]);
  assert.equal(K.burn(c, 122000), "candle");
  assert.equal(K.look(c, 122000).candles, 0);
  assert.equal(K.burn(c, 166999), "candle");
  assert.equal(K.burn(c, 167000), "default");
  assert.equal(c.seats[0].candles, 2, "looking spends nothing");
});

test("an entry never costs more than its rope and its candles, and a wrong number costs nothing", () => {
  const c = K.openClock(st(), {match: true});
  const all = K.step(c, [0, {t: "pass"}, 100000], answer);
  assert.equal(all.seats[0].left, 900 - 165);
  for(const bad of [-5, 1.5, "9", NaN, null, undefined, Infinity])
    assert.equal(K.step(c, [0, {t: "pass"}, bad], answer).seats[0].left, 900, String(bad));
});

test("tapping never buys time: a pitch chosen and taken back, a payment opened and cancelled, keep one rope and one free 2 s", () => {
  const paying = st({pending: {kind: "pay", seat: 0, card: {}}});
  let c = K.openClock(st(), {match: true}), at = 0;
  const go = (a, ms, after) => { at += ms; c = K.step(c, [0, a, K.seconds(c, at)], after); };
  for(let i = 0; i < 20; i++){ go({t: "play"}, 950, paying); go({t: "paySel"}, 950, paying); go({t: "payCancel"}, 950, st()); }
  assert.equal(c.now.id, 1, "still the first decision");
  assert.equal(c.now.spent, 55);
  assert.equal(c.seats[0].left, 845);
  assert.equal(c.now.left, 20);
  /* the first payment leaves at least 30 s, and only the first one does */
  let d = K.step(K.openClock(st()), [0, {t: "play"}, 70], paying);
  assert.equal(d.now.left, 30);
  d = K.step(d, [0, {t: "payCancel"}, 25], st());
  d = K.step(d, [0, {t: "play"}, 0], paying);
  assert.equal(d.now.left, 5);
  /* paid: the game has moved, and what comes next is a new decision */
  assert.equal(K.step(d, [0, {t: "payConfirm"}, 0], st({pending: {kind: "boost", seat: 0}})).now.left, 30);
});

test("the seconds may be split any way at all: the same clock", () => {
  let x = 7; const rnd = n => { x = (x * 1103515245 + 12345) & 0x7fffffff; return x % n; };
  for(let k = 0; k < 400; k++){
    const total = rnd(200), foeLeft = [900, 40, 29, 5][rnd(4)], meLeft = [900, 120, 31, 29][rnd(4)];
    const c0 = K.openClock(st(), {match: true});
    if(foeLeft < 30 && meLeft < 30) continue;   /* both under 30 s is already LAST LIGHT */
    c0.seats[0].left = meLeft; c0.seats[1].left = foeLeft; c0.seats[0].candles = rnd(3);
    const one = K.step(c0, [0, {t: "defend"}, total], st());
    let many = c0, left = total;
    while(left > 0){ const d = 1 + rnd(left); many = K.step(many, [0, {t: "defend"}, d], st()); left -= d; }
    assert.deepEqual(many, one, "total " + total);
  }
});

test("a candle comes back after three of your own turns with none lit", () => {
  let c = K.step(K.openClock(st()), [0, {t: "endTurn"}, 80], st({turn: 2, turnPlayer: 1, priority: 1}));
  assert.equal(c.seats[0].candles, 1);
  const seen = [];
  for(let turn = 2; turn <= 9; turn++){
    const s = (turn + 1) % 2;
    c = K.step(c, [s, {t: "endTurn"}, 0], st({turn: turn + 1, turnPlayer: 1 - s, priority: 1 - s}));
    seen.push(c.seats[0].candles);
  }
  /* turn 1's own end is the first clean count only if no candle was lit in it: it was, so turns 3, 5, 7 bring it back */
  assert.deepEqual(seen, [1, 1, 1, 1, 1, 2, 2, 2]);
  assert.equal(c.seats[1].candles, 2, "never more than two");
});

test("the match clock: 0:00 loses; both under 30 s light the last lamp instead, and nobody falls to zero there", () => {
  const c = K.openClock(st(), {match: true}); c.seats[0].left = 20;
  assert.equal(K.burn(c, 21000), null);
  assert.equal(K.burn(c, 22000), "lost");
  const d = K.openClock(st(), {match: true}); d.seats[0].left = 40; d.seats[1].left = 12;
  assert.equal(K.look(d, 12000).light, false);
  assert.equal(K.look(d, 13000).light, true);
  const lit = K.step(d, [0, {t: "pass"}, 60], answer);
  assert.equal(lit.light, true);
  assert.deepEqual(lit.seats.map(s => s.left), [29, 12]);
  assert.equal(lit.now.left, 15);
  /* from here: 15 s, no candle, the clocks stand still, a default is not counted */
  assert.equal(K.burn(lit, 17000), "default");
  const on = K.step(lit, [1, {t: "pass"}, 60, 1], st());
  assert.deepEqual([on.seats[1].left, on.seats[1].candles, on.seats[1].defaults], [12, 2, 0]);
});

test("a table with the rope switched off still runs a match clock if it has one, and never plays a default", () => {
  const c = K.openClock(st(), {rope: false, match: true});
  assert.equal(K.burn(c, 500000), null);
  assert.equal(K.look(c, 500000).left, null);
  assert.equal(K.look(c, 502000).match[0], 400);
  assert.equal(K.burn(c, 902000), "lost");
  assert.equal(K.burn(K.openClock(st(), {rope: false}), 1e9), null);
});

/* ---- every question the game can ask ------------------------------------------------------------------------------- */
/* a seat's own play up to a chance point, then silence: so the defaults meet half-paid cards, sheets half answered, blocks half declared */
const kinds = new Map();
const note = g => { const k = g.pending ? "pending:" + g.pending.kind + (g.pending.from === "prompt" ? "/prompt" : "") : g.prompt ? "prompt:" + g.prompt.tag
  : g.phase === "end" ? (g.arsenalFor != null ? "arsenal" : "pitch") : K.allow(g); kinds.set(k, (kinds.get(k) || 0) + 1); };
function check(g, where){
  const bad = INV.check(g).filter(v => v.level !== "warn");
  assert.deepEqual(bad, [], where);
}
function moveOf(g){
  for(const s of [J.waitingOn(g), 1 - J.waitingOn(g)]){
    const a = SP.act(g, s, {search: false});
    if(a && J.legal(g, a, s) === null) return [s, a];
  }
  return null;
}

test("a default for every kind of question: legal, and it always moves the game on", () => {
  for(let i = 0; i < KEYS.length; i++) for(const hop of [1, 5]){
    let g = ask(deal(KEYS[i], KEYS[(i + hop) % KEYS.length], "clock-kinds-" + hop, hop % 2)), c = K.openClock(g);
    for(let n = 0; n < 1500 && !g.over && g.turn < 26; n++){
      const seat = J.waitingOn(g);
      if(seat == null) break;
      note(g);
      const r = K.playDefault(g, c, 0);
      assert.equal(r.error, null, KEYS[i] + " turn " + g.turn + " " + JSON.stringify(g.prompt || (g.pending && g.pending.kind)));
      assert.ok(r.log.length > 0 && r.log.length <= 40, "a default of " + r.log.length + " actions");
      const m = moveOf(g);
      if(!m) break;
      const q = K.playEntry(g, c, m); assert.equal(q.error, null);
      g = q.state; c = q.clock;
    }
  }
  const want = J.PENDING_KINDS.map(k => "pending:" + k).concat(["pay", "pick", "soak", "opt", "modal", "alloc", "target"].map(k => "prompt:" + k), ["arsenal", "pitch", "turn", "block", "other"]);
  const missing = want.filter(k => !kinds.has(k));
  if(process.env.KINDS) console.log([...kinds].map(x => x.join(" ")).join(", "));
  /* reached by no such game; each is asked for by hand below */
  assert.deepEqual(missing.filter(k => BYHAND.indexOf(k) < 0), [], "never met: " + missing.join(", "));
});
const BYHAND = ["pending:split", "pending:xval", "pending:discost", "pending:soulcost", "pending:boardcost", "pending:usurp", "pending:bancost",
  "pending:charge", "pending:addPay", "pending:fuse", "pending:abtarget", "prompt:alloc", "prompt:target", "prompt:modal"];

test("the questions no such game asks, by hand: the plainest answer to each", () => {
  const g0 = deal("kayo", "dash", "clock-hand", 0), card = {name: "A Card", uid: 900, tt: "Generic Action", tx: ""};
  const pend = (kind, o) => J.defaultFor({...g0, pending: {kind, seat: 0, card, ...o}}, 0);
  assert.deepEqual(pend("pay", {need: 3}), {t: "payCancel"});
  assert.deepEqual(pend("abtarget", {uids: [1]}), {t: "payCancel"});
  assert.deepEqual(pend("boost"), {t: "boost", yes: false});
  assert.deepEqual(pend("addPay"), {t: "addPay", yes: false});
  assert.deepEqual(pend("fuse", {uids: [4], types: ["ice"]}), {t: "fuse", uid: null});
  assert.deepEqual(pend("charge", {uids: [4]}), {t: "charge", uid: null});
  assert.deepEqual(pend("bancost", {uids: [4]}), {t: "bancost", uid: null});
  assert.deepEqual(pend("xval", {max: 3}), {t: "xval", x: 0});
  for(const k of ["discost", "soulcost", "boardcost", "usurp"]) assert.deepEqual(pend(k, {uids: [7, 8]}), {t: k, uid: 7}, k);
  assert.equal(J.defaultFor({...g0, pending: {kind: "pay", seat: 1, card}}, 0), null, "never an answer for the other seat");
  const sheet = p => J.defaultFor({...g0, prompt: {side: 0, src: "A Card", ...p}}, 0), cards = [{uid: 1, name: "a"}, {uid: 2, name: "b"}, {uid: 3, name: "c"}];
  assert.deepEqual(sheet({tag: "modal", options: ["x", "y"], choice: null}), {t: "promptChoose", choice: 0});
  assert.deepEqual(sheet({tag: "modal", options: ["x", "y"], choice: 1}), {t: "promptConfirm"}, "a choice already made stands");
  assert.deepEqual(sheet({tag: "modal", options: ["x", "y"], choice: 1, optional: true}), {t: "promptChoose", choice: "decline"});
  assert.deepEqual(sheet({tag: "target", cards, choice: null}), {t: "promptChoose", choice: 0});
  assert.deepEqual(sheet({tag: "pay", cost: 1, choice: "pay"}), {t: "promptChoose", choice: "decline"});
  assert.deepEqual(sheet({tag: "alloc", cards, sel: [0, 0], max: 3}), {t: "promptDecline"});
  assert.deepEqual(sheet({tag: "alloc", cards, sel: [], max: 3}), {t: "promptConfirm"});
  assert.deepEqual(sheet({tag: "soak", options: [{cost: 1, n: 1}], sel: [0]}), {t: "promptSel", i: 0}, "a barrier not paid for is taken back");
  assert.deepEqual(sheet({tag: "pick", cards, sel: [], min: 2, max: 2}), {t: "promptSel", i: 0});
  assert.deepEqual(sheet({tag: "pick", cards, sel: [0], min: 2, max: 2}), {t: "promptSel", i: 1});
  assert.deepEqual(sheet({tag: "pick", cards, sel: [2], min: 1, max: 1}), {t: "promptConfirm"}, "a card already chosen stands");
  assert.deepEqual(sheet({tag: "pick", cards, sel: [2], min: 0, max: 1, optional: true}), {t: "promptSel", i: 2}, "an optional pick is no");
});

test("a default of several actions is one default: a payment taken back, then the turn ended", () => {
  const g = deal("kayo", "dash", "think", 0), c = K.openClock(g);
  const card = g.sides[0].hand.find(x => { const r = J.reduce(g, {t: "play", uid: x.uid, from: "hand"}, 0); return !r.error && r.state.pending && r.state.pending.kind === "pay"; });
  const half = K.playEntry(g, c, [0, {t: "play", uid: card.uid, from: "hand"}, 5]);
  const r = K.playDefault(half.state, half.clock, 160);
  assert.deepEqual(r.log.map(e => [e[1].t, e[2], e[3]]), [["payCancel", 160, 1], ["endTurn", 0, 1]]);
  assert.equal(r.clock.seats[0].defaults, 1);
  assert.equal(r.state.sides[0].hand.length, g.sides[0].hand.length, "nothing was spent");
});

test("silence, in every hero's chair: the third default ends it, nothing refused, nothing broken", () => {
  let games = 0;
  for(let i = 0; i < KEYS.length; i++) for(const mute of [0, 1]){
    const foe = KEYS[(i + 3) % KEYS.length], heroes = mute ? [foe, KEYS[i]] : [KEYS[i], foe];
    let g = ask(deal(heroes[0], heroes[1], "clock-mute-" + i, i % 2)), c = K.openClock(g, {match: true}), n = 0;
    while(!g.over && n++ < 900){
      if(J.waitingOn(g) === mute){
        const ms = 1000 * (T.FREE + 400), is = K.burn(c, ms);
        if(is === "lost"){ const r = K.playEntry(g, c, [mute, {t: "timeout"}, K.seconds(c, ms)]); assert.equal(r.error, null); g = r.state; c = r.clock; break; }
        assert.equal(is, "default");
        const r = K.playDefault(g, c, K.seconds(c, ms));
        assert.equal(r.error, null); g = r.state; c = r.clock;
      } else {
        const m = moveOf(g); assert.ok(m, "nobody can move"); const r = K.playEntry(g, c, m); assert.equal(r.error, null); g = r.state; c = r.clock;
      }
      check(g, KEYS[i] + " turn " + g.turn);
    }
    assert.ok(g.over, KEYS[i] + " never ended");
    if(g.over.how === "clock"){ assert.equal(g.over.winner, 1 - mute); assert.equal(c.seats[mute].defaults, 2); games++; }
    else assert.equal(g.over.winner, 1 - mute, "a silent seat does not win");
    assert.equal(c.seats[1 - mute].defaults, 0);
    assert.equal(c.seats[mute].candles, 0);
  }
  assert.ok(games >= KEYS.length, games + " of " + 2 * KEYS.length + " ended on the clock");
});

/* ---- two phones ----------------------------------------------------------------------------------------------------- */
test("one allowance from either seat's view, one fold on both phones' logs", () => {
  let steps = 0;
  for(const pair of [["kayo", "arakni"], ["iyslander", "dorinthea"], ["dash", "enigma"]].map(p => p.map((k, i) => KEYS.indexOf(k) >= 0 ? k : KEYS[i]))){
    const t = LP.play(pair), log = t.ss[0].log().map((e, i) => [e.seat, LP.fat(e.action), (i * 7) % 13 === 0 ? 40 : i % 3]);
    const whole = LP.truthOf(t.lob, t.deckSeeds);
    let g = whole, copies = [0, 1].map(s => V.leanCopy(LP.deal(require("../engine/lobby.js").matchSpec(t.lob, {seat: s, deckSeed: t.deckSeeds[s]})), s));
    let c = K.openClock(g, {match: true}), cs = copies.map(x => K.openClock(x, {match: true}));
    assert.ok(log.length > 100);
    for(const e of log){
      assert.equal(K.allow(V.view(g, 0)), K.allow(V.view(g, 1)));
      assert.equal(K.allow(V.view(g, 0)), K.allow(g));
      const r = K.playEntry(g, c, e); assert.equal(r.error, null); g = r.state; c = r.clock;
      copies = copies.map((x, s) => { const q = K.playEntry(x, cs[s], e); assert.equal(q.error, null); cs[s] = q.clock; return q.state; });
      assert.deepEqual(cs[0], c); assert.deepEqual(cs[1], c);
      assert.deepEqual(copies.map(x => x.lastLight), [g.lastLight, g.lastLight]);
      steps++;
      if(g.over) break;
    }
    const f = K.foldLog(whole, plain(log), {match: true});
    assert.equal(f.error === null || f.error === "the game is over", true, f.error); assert.deepEqual(f.clock, c); assert.deepEqual(f.state.over, g.over);
  }
  assert.ok(steps > 400, steps + " steps");
});

/* ---- LAST LIGHT ----------------------------------------------------------------------------------------------------- */
const endTurns = (g, until) => { for(let i = 0; i < 400 && !g.over && g.turn < until; i++){ const s = J.waitingOn(g); g = J.reduce(g, J.defaultFor(g, s), s).state; } return g; };
const hp = (g, a, b) => ({...g, sides: g.sides.map((s, i) => ({...s, hp: [a, b][i]}))});

test("LAST LIGHT: the turn is finished, two more each, then higher life wins and level is a draw", () => {
  const g0 = deal("kayo", "dash", "clock-light", 0);
  const lit = J.lastLight(g0);
  assert.deepEqual(lit.lastLight, {from: 1, ends: 5, cup: false});
  assert.equal(J.lastLight(lit), lit, "lit once");
  const five = endTurns(hp(lit, 9, 12), 5);
  assert.ok(!five.over, "turn 5 is played");
  const end = endTurns(five, 99);
  assert.deepEqual(end.over, {winner: 1, how: "clock", light: true});
  assert.equal(J.waitingOn(end), null);
  assert.deepEqual(endTurns(hp(lit, 12, 9), 99).over.winner, 0);
  const draw = endTurns(hp(lit, 9, 9), 99);
  assert.deepEqual(draw.over, {winner: null, how: "clock", light: true});
  assert.match(J.drawText(draw.over, draw.sides).note, /Last Light/);
  assert.ok(!endTurns(hp(g0, 9, 12), 9).over, "no light, no end");
  assert.equal(INV.check(end).filter(v => v.level !== "warn").length, 0);
});

test("LAST LIGHT in a cup: level plays on, a turn at a time, then the shared dice: always a winner", () => {
  const lit = J.lastLight(deal("kayo", "dash", "clock-cup", 0), {cup: true});
  const six = endTurns(hp(lit, 9, 9), 6);
  assert.ok(!six.over && six.lastLight.ends === 6);
  assert.deepEqual(endTurns(hp(six, 8, 9), 99).over, {winner: 1, how: "clock", light: true}, "the first turn that ends unlevel decides");
  const dice = endTurns(hp(lit, 9, 9), 99);
  assert.equal(dice.turn, 10); assert.ok(dice.over.winner === 0 || dice.over.winner === 1);
  assert.deepEqual(endTurns(hp(lit, 9, 9), 99).over, dice.over, "and the dice are the game's own");
});

test("nobody can light it: it is no action, only the log's own seconds", () => {
  assert.ok(J.ACTIONS.every(a => !/light/i.test(a)));
  let g = deal("kayo", "dash", "clock-fold", 0), c = K.openClock(g, {match: true});
  c.seats[0].left = 31; c.seats[1].left = 20;
  let r = K.playEntry(g, c, [0, {t: "endTurn"}, 1]);
  assert.equal(r.state.lastLight, undefined); assert.equal(r.clock.seats[0].left, 30);
  r = K.playEntry(g, c, [0, {t: "endTurn"}, 2]);
  assert.deepEqual(r.state.lastLight, {from: 1, ends: 5, cup: false}); assert.equal(r.clock.light, true);
});

test("time run out: the seat that says it loses, on both sides, and the feed says so", () => {
  for(const s of [0, 1]){
    const g = deal("kayo", "dash", "clock-out", 0), r = J.reduce(g, {t: "timeout"}, s);
    assert.deepEqual(r.state.over, {winner: 1 - s, how: "clock"});
    assert.match(r.state.feed[r.state.feed.length - 1], /out of time/);
    assert.equal(J.legal(r.state, {t: "timeout"}, 1 - s), "the game is over");
  }
});
