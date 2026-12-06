/* tools/matchups.js (M10) — the instrument's own books must balance, and its verdict must read its counters.
   Sabotaged: dropping the "other" damage kind fails the life census; counting a pitched card or a played one as
   nothing fails the fate census; swapping the DECK/PILOT tests fails the verdict drill. */
const test = require("node:test");
const assert = require("node:assert");
const M = require("../tools/matchups.js");
const S = require("../tools/selfplay.js");

test("matchups: every point of life a hero lost is counted as damage of some kind", () => {
  /* azalea v kayo at 15839 deals OTHER damage (6, measured v7.48): the kind a combat-only count would drop */
  for(const [a, b, seed, first] of [["kayo", "fai", 7919, 0], ["blaze", "iyslander", 7920, 0], ["azalea", "kayo", 15839, 1]]){
    const g = S.match(a, b, seed, first), start = [g.sides[0].hp, g.sides[1].hp];
    const o = M.observeGame(a, b, seed, first);
    const end = S.play(S.match(a, b, seed, first), 4000).game;   /* deterministic: the same game again */
    [0, 1].forEach(v => {
      const d = o.st[1 - v].dmg, dealt = d.combat + d.arcane + d.other;
      assert.ok(dealt >= start[v] - end.sides[v].hp, `${a} v ${b}: seat ${v} lost ${start[v] - end.sides[v].hp}, counted ${dealt}`);
    });
    assert.strictEqual(o.st[0].wins + o.st[1].wins + o.st[0].draws, 1, "one result a game");
  }
});

test("matchups: every card that entered a hand has exactly one fate", () => {
  const o = M.observeGame("viserai", "dorinthea", 7919, 1);
  [0, 1].forEach(s => Object.entries(o.st[s].cards).forEach(([nm, f]) =>
    assert.strictEqual(f.played + f.pitched + f.blocked + f.other + f.held, f.drawn, `${nm}: ${JSON.stringify(f)}`)));
  const pitched = Object.values(o.st[0].cards).reduce((x, f) => x + f.pitched, 0);
  assert.ok(pitched > 0, "a whole game pitches something");
  /* a card leaves the hand at its payment, not its `play` (v7.48: every play read as "other" until the tool remembered it) */
  const played = Object.values(o.st[0].cards).reduce((x, f) => x + f.played, 0);
  assert.ok(played > 0, "a whole game plays something");
});

test("matchups: the verdict reads the counters (PILOT, DECK, VARIANCE)", () => {
  const seat = (over, dmg, turns) => Object.assign(M.freshSeat(), {games: 4, over, turns, dmg: {combat: dmg, arcane: 0, other: 0}});
  assert.strictEqual(M.verdict(seat(8, 40, 20), seat(0, 40, 20)).k, "PILOT");
  assert.strictEqual(M.verdict(seat(1, 20, 20), seat(1, 40, 20)).k, "DECK");
  assert.strictEqual(M.verdict(seat(1, 38, 20), seat(1, 40, 20)).k, "VARIANCE");
});

test("matchups: unplayed ranks non-blue cards by their idle share", () => {
  const s = M.freshSeat();
  s.cards = {A: {drawn: 10, played: 9, pitched: 1, blocked: 0, other: 0, held: 0, blue: false},
             B: {drawn: 10, played: 1, pitched: 5, blocked: 0, other: 0, held: 4, blue: false},
             C: {drawn: 10, played: 0, pitched: 10, blocked: 0, other: 0, held: 0, blue: true}};
  assert.deepStrictEqual(M.unplayed(s).map(c => c.nm), ["B", "A"]);
});
