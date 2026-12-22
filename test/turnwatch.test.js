/* ============================================================
   turnwatch.test.js — THE TURN, WATCHED OVER WHOLE GAMES (v8.99)

   User, 2026-12-22: "Revisit the cr in regards to the phases and the turn structure." Every hero plays a whole game by the table's own
   policy; at every accepted action the state is read against the Comprehensive Rules' turn (chapter 4: the Start, Action and End
   Phases). The unit drills test each step on a built board; this one asks that nothing any deck does breaks the frame.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const W = require("./helpers/extract").loadData(), E = n => require(path.join(__dirname, "../engine", n + ".js"));
const J = E("judge"), S = E("sparring"), Ses = require("../ui/session.js");
const env = {...W, DAWN_POOL: require("../data/pool.js"), DawnCards: E("cards"), DawnJudge: J, DawnGame: E("game"), DawnBuild: E("build"), DawnSparring: S};
const HEROES = W.HEROES.map(h => h.k).filter(k => W.DECKS[k]);

/* a printed "at the beginning of your action phase ... gain {r}" (Vigor) pays into the new turn; nothing else may */
const payer = c => /resource|\{r\}|vigor/i.test(String((c.card || c).tx || "") + (c.card || c).name);

/* one step of a game, judged; `n` is the state after `p`. Exported shape: a list of what is wrong */
function judgeStep(p, n){
  const bad = [], say = x => bad.push(x);
  if(n.phase === "start") say("CR 4.2.3: a game never rests in the start phase");
  if(n.priority != null && n.phase !== "action") say("CR 4.2.1, 4.4.1: priority in the " + n.phase + " phase");
  if(n.turn === p.turn || n.over) return bad;
  const now = n.sides[n.turnPlayer], old = n.sides[1 - n.turnPlayer], was = p.sides[1 - n.turnPlayer];
  if(n.turn !== p.turn + 1) say("a turn was skipped: " + p.turn + " -> " + n.turn);
  if(n.turnPlayer === p.turnPlayer) say("CR 4.4.4: the same turn-player again");
  if(n.phase !== "action") say("CR 4.2.3: the turn opened in the " + n.phase + " phase");
  if(!n.prompt && n.priority !== n.turnPlayer) say("CR 4.3.3: the turn-player does not hold priority");
  if(now.ap !== 1) say("CR 4.3.2: the turn-player has " + now.ap + " action points");
  if(old.ap) say("CR 4.4.3e: " + old.ap + " action points kept");
  if(old.res) say("CR 4.4.3e: " + old.res + " resources kept");
  if(now.res && !(p.sides[n.turnPlayer].board || []).some(payer)) say("a new turn opened with " + now.res + " resources nobody printed");
  for(const x of n.sides) if((x.pitch || []).length) say("CR 4.4.3c: " + x.pitch.length + " cards left in the pitch zone");
  if(Object.values(old.weaponUsed || {}).some(Boolean)) say("CR 4.4.3d: a permanent stayed tapped");
  if(old.deck.length && old.hand.length < Math.min(old.int, was.int)) say("CR 4.4.3f: " + old.hand.length + " cards in hand, intellect " + old.int);
  if(p.turn === 1 && now.deck.length && now.hand.length < now.int) say("CR 4.4.3f: the first turn draws for both");
  return bad;
}

test("every hero's game keeps the turn's frame: phases, priority, the action point, the end phase's order", () => {
  let turns = 0, actions = 0;
  HEROES.forEach((hero, i) => {
    const foe = HEROES[(i + 7) % HEROES.length]; let st = Ses.deal({hero, foe, seed: "watch" + i, first: i % 2}, env).state;
    for(let k = 0; k < 3000 && !st.over; k++){
      const seat = J.waitingOn(st); if(seat == null) break;
      const a = S.act(st, seat, {}); if(!a) break;
      const o = J.reduce(st, a, seat); assert.equal(o.error, null, `${hero} v ${foe}: ${JSON.stringify(a)} refused: ${o.error}`);
      assert.deepEqual(judgeStep(st, o.state), [], `${hero} v ${foe}, turn ${o.state.turn}, after ${JSON.stringify(a)}`);
      if(o.state.turn !== st.turn) turns++; actions++; st = o.state;
    }
  });
  assert.ok(turns > 150 && actions > 3000, `too little seen: ${turns} turns, ${actions} actions`);
});

test("the watcher sees each fault it is there for", () => {
  let st = Ses.deal({hero: "bravo", foe: "fai", seed: "w", first: 0}, env).state, prev = null;
  for(let k = 0; k < 400 && (st.turn < 4 || !prev || prev.turn === st.turn); k++){ prev = st; st = J.reduce(st, S.act(st, J.waitingOn(st), {}), J.waitingOn(st)).state; }
  assert.deepEqual(judgeStep(prev, st), []);
  const side = (i, x) => ({...st, sides: st.sides.map((s, j) => j === i ? {...s, ...x} : s)}), me = st.turnPlayer, op = 1 - me;
  for(const [n, re] of [[{...st, phase: "start"}, /4\.2\.3/], [{...st, phase: "end"}, /4\.4\.1/], [{...st, turnPlayer: op, priority: op}, /4\.4\.4/], [{...st, priority: op}, /4\.3\.3/], [side(me, {ap: 0}), /4\.3\.2/],
    [side(op, {ap: 1}), /4\.4\.3e/], [side(op, {res: 2}), /4\.4\.3e/], [side(op, {pitch: [{uid: 1}]}), /4\.4\.3c/], [side(op, {weaponUsed: {7: true}}), /4\.4\.3d/], [side(op, {hand: []}), /4\.4\.3f/]])
    assert.ok(judgeStep(prev, n).some(x => re.test(x)), "blind to " + re + ": " + judgeStep(prev, n));
});
