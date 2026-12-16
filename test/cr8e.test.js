/* ============================================================
   CHAPTER 8 OF THE CR, PART 5 (section 5, rules 34 to 58: freeze,
   pitch, clash, amp, mark, steal, the crowd's boo, sharpen), ASKED OF
   THE ENGINE (P5g4b).

   Each is asked through the real effects context (`H.runOps`,
   `resolveClash`, `beginEndPhase`) and the real sheet (`J.openPrompt`).
   One was WRONG and is fixed here: a clash scored a card with no power,
   and an empty deck, as a 0-power reveal, so a 0-power attack revealed
   against either tied instead of winning (CR 8.5.45b). What the pool
   never prints is in tools/approx.js: `pitch-many-never-printed`
   (8.5.44a), `steal-equipped-never-printed` (8.5.54b),
   `cheer-never-happens` (8.5.57a).
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("./helpers/judged.js");
const J = H.J;
const P = require("../engine/parser.js");
const E = require("../engine/effects.js");
const CR = require("../data/cr.js");
const crText = n => CR.rows.find(r => r.r === n).t;

const skip = !H.hasDb() && "no cached card database";
const mk = (n, p, u) => Object.assign({}, H.card(n, p), {uid: u});
const unwrap = o => (o && o.game) || o;
const feedOf = g => (g.feed || []).map(f => typeof f === "string" ? f : (f && f.t) || "").join(" | ");
const attack = (uid, power) => ({name: "Atk " + uid, uid, pitch: 1, cost: 0, power,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []});
const nonAttack = uid => ({name: "Act " + uid, uid, pitch: 1, cost: 0, power: null,
  tt: "Generic Action", ty: ["Generic", "Action"], tx: "", kw: []});

/* ---- CLASH (CR 8.5.45) ------------------------------------------------ */

function clash(mine, theirs){
  const cc = mk("Clash of Might", 1, "cc1");
  const g = H.state({name: "Alice", deck: mine ? [mine] : []}, {name: "Bob", deck: theirs ? [theirs] : []},
                    {turn: 3, actor: 0});
  return unwrap(H.fx(g, (fx, n) => fx.resolveClash(n, 0, [cc])));
}
const might = g => [(g.sides[0].board || []).length, (g.sides[1].board || []).length];

test("a clash is won by the greater {p}, and a tie wins nothing (CR 8.5.45, 8.5.45a, 8.5.45c)", {skip}, () => {
  assert.match(crText("8.5.45a"), /greatest \{p\} value is considered to have won/);
  assert.deepEqual(might(clash(attack("m", 5), attack("t", 2))), [1, 0], "the greater power wins the token");
  assert.deepEqual(might(clash(attack("m", 2), attack("t", 5))), [0, 1]);
  assert.deepEqual(might(clash(attack("m", 3), attack("t", 3))), [0, 0], "a tie: no winner");
});

test("no power, or no card, loses to ANY power — even 0 (CR 8.5.45b)", {skip}, () => {
  assert.match(crText("8.5.45b"), /any other revealed card with the power property is considered to have greater power/);
  /* THE FIX. Both of these read 0 against 0 and tied before P5g4b. */
  assert.deepEqual(might(clash(attack("m", 0), nonAttack("t"))), [1, 0], "a 0-power attack beats a card with no power");
  assert.deepEqual(might(clash(nonAttack("m"), attack("t", 0))), [0, 1], "on either side");
  assert.deepEqual(might(clash(attack("m", 0), null)), [1, 0], "a 0-power attack beats an empty deck");
  const out = clash(attack("m", 0), nonAttack("t"));
  assert.match(feedOf(out), /\(no power\)/, "the feed says the card had no power, not that it had 0");
});

test("two cards with no power, or two empty decks, are no winner (CR 8.5.45c, 8.5.45d)", {skip}, () => {
  assert.match(crText("8.5.45d"), /less than two clashing heroes, the clash effect fails/);
  assert.deepEqual(might(clash(nonAttack("m"), nonAttack("t"))), [0, 0]);
  assert.deepEqual(might(clash(nonAttack("m"), null)), [0, 0], "no power against no card: neither has power");
  const both = clash(null, null);
  assert.deepEqual(might(both), [0, 0]);
  assert.match(feedOf(both), /a tie, no winner/);
});

/* ---- FREEZE (CR 8.5.34) ----------------------------------------------- */

test("a frozen card cannot be played; freezing it again does not fail; its freezer's turn thaws it (CR 8.5.34, 8.5.34a, 8.5.34b)", {skip}, () => {
  assert.match(crText("8.5.34b"), /does not fail/);
  /* The freeze op's actor is the hero whose object is frozen (Cold Snap's else-branch); seat 0 chooses. */
  const g0 = H.state({name: "Iyslander"}, {name: "Them", arsenal: mk("Ice Bolt", 1, "ar1")}, {actor: 1, turnPlayer: 0, turn: 4});
  let g = J.openPrompt(H.runOps(g0, [["freeze"]], "Cold Snap"));
  assert.equal(g.sides[1].arsenal._frozenBy, 0, "one object: frozen on the spot, by seat 0 (8.5.34a: the controller froze it)");
  assert.equal(P.playableFromZone(g.sides[1].arsenal, "arsenal", {}), false, "a frozen card cannot be played");
  /* a second freeze still finds it and still applies — it does not fail */
  g = J.openPrompt(H.runOps({...g, actor: 1}, [["freeze"]], "Cold Snap"));
  assert.ok(!/nothing to freeze/.test(feedOf(g)), "the second freeze found nothing — it failed");
  assert.equal(g.sides[1].arsenal._frozenBy, 0, "still frozen");
  const th = E.thawFreeze(g, 0);
  assert.equal(th.game.sides[1].arsenal._frozenBy, undefined, "unfrozen at the start of the freezer's turn");
  assert.ok(P.playableFromZone(th.game.sides[1].arsenal, "arsenal", {}));
});

/* ---- PITCH (CR 8.5.44) ------------------------------------------------ */

test("pitch as an effect: into the OWNER's pitch zone, gaining its pitch in resources (CR 8.5.44)", {skip}, () => {
  assert.match(crText("8.5.44"), /gains assets equal to its pitch/);
  const blue = mk("Snatch", 3, "b1");
  const g0 = H.state({res: 1, deck: [blue, mk("Snatch", 1, "d2")]}, {res: 0, deck: [mk("Snatch", 3, "f1")]}, {actor: 0, turnPlayer: 0, turn: 3});
  const g = H.runOps(g0, [["reveal", 1], ["revColorPitch", 3]], "Saltwater Swell");
  assert.deepEqual(g.sides[0].pitch.map(c => c.uid), ["b1"], "the revealed blue is in its owner's pitch zone");
  assert.deepEqual(g.sides[0].deck.map(c => c.uid), ["d2"], "and off the deck");
  assert.equal(g.sides[0].res, 4, "1 + its pitch of 3");
  assert.deepEqual(g.sides[1].pitch || [], [], "the other seat's pitch zone untouched");
  /* not blue: nothing is pitched and nothing gained */
  const r = H.runOps(H.state({res: 1, deck: [mk("Snatch", 1, "r1")]}, {}, {actor: 0, turnPlayer: 0, turn: 3}),
                     [["reveal", 1], ["revColorPitch", 3]], "Saltwater Swell");
  assert.equal(r.sides[0].res, 1);
  assert.deepEqual(r.sides[0].deck.map(c => c.uid), ["r1"]);
});

/* ---- AMP (CR 8.5.47) -------------------------------------------------- */

test("amp N adds to the NEXT arcane damage only, and dies with the turn (CR 8.5.47)", {skip}, () => {
  assert.match(crText("8.5.47"), /the next time an event the player controls would deal arcane damage this turn/);
  const g0 = H.state({}, {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3});
  const g = H.runOps(g0, [["amp", 1], ["arcane", 3], ["arcane", 3]], "Arcane Twining");
  assert.equal(g.sides[1].hp, 20 - 4 - 3, "the first arcane is 3 + 1; the second is 3");
  assert.equal(g.sides[0].amp, 0, "spent");
  /* an unspent amp does not outlive the turn */
  const left = H.runOps(g0, [["amp", 2]], "Arcane Twining");
  assert.equal(left.sides[0].amp, 2);
  const ended = E.beginEndPhase({...left, phase: "end"}, 0).game;
  assert.equal(ended.sides[0].amp, 0, "swept at the end of the turn");
});

/* ---- MARK (CR 8.5.50) ------------------------------------------------- */

test("mark gives the hero the marked condition, and a second mark keeps it (CR 8.5.50)", {skip}, () => {
  assert.match(crText("8.5.50"), /that hero has the marked condition/);
  const g0 = H.state({}, {}, {actor: 0, turnPlayer: 0, turn: 3});
  assert.ok(!g0.sides[1].marked);
  const g = H.runOps(g0, [["mark"]], "Mark the Prey");
  assert.equal(g.sides[1].marked, true, "the opposing hero is marked");
  assert.ok(!g.sides[0].marked, "not the marker");
  assert.equal(H.runOps(g, [["mark"]], "Mark the Prey").sides[1].marked, true);
});

/* ---- STEAL (CR 8.5.54) ------------------------------------------------ */

test("steal: the thief gains control of the ally, and the owner is remembered (CR 8.5.54, 8.5.54a)", {skip}, () => {
  assert.match(crText("8.5.54"), /the player gains control of the object/);
  const ally = {card: mk("Swabbie", 2, "al1"), kind: "ally", spent: true, uid: "al1", life: 3};
  const g0 = H.state({name: "Jack"}, {name: "Them", board: [ally]}, {actor: 0, turnPlayer: 0, turn: 3});
  const g = J.openPrompt(H.runOps(g0, [["stealAlly", 1]], "Jack Be Quick"));
  const mine = (g.sides[0].board || []).find(b => b.uid === "al1");
  assert.ok(mine, "the ally is on the thief's side");
  assert.equal(mine.owner, 1, "owned by the seat it came from");
  assert.equal(mine.spent, false, "untapped");
  assert.ok(!(g.sides[1].board || []).some(b => b.uid === "al1"), "and gone from its owner's side");
  /* nothing to steal: said, not crashed */
  const none = J.openPrompt(H.runOps(H.state({}, {}, {actor: 0, turnPlayer: 0, turn: 3}), [["stealAlly", 1]], "Jack Be Quick"));
  assert.match(feedOf(none), /no ally to steal/);
});

/* ---- THE CROWD BOOS (CR 8.5.57) --------------------------------------- */

test("the crowd boos: the player is booed, and each boo counts (CR 8.5.57)", {skip}, () => {
  assert.match(crText("8.5.57"), /The player that is cheered\/booed is considered to be cheered\/booed/);
  const g0 = H.state({}, {}, {actor: 0, turnPlayer: 0, turn: 3});
  const g = H.runOps(g0, [["boo"], ["boo"]], "Villainous Pose");
  assert.equal(g.sides[0].hist.booed, 2, "booed twice");
  assert.ok(!(g.sides[1].hist || {}).booed, "only the booed player");
});

/* ---- SHARPEN (CR 8.5.58) ---------------------------------------------- */

test("sharpen: a +1{p} counter now, all of them gone at the end phase (CR 8.5.58, 8.5.58a)", {skip}, () => {
  assert.match(crText("8.5.58"), /put a \+1 \{p\} counter on it, and then at the beginning of the end phase, remove all/);
  const sword = {uid: "sw1", name: "Probe Sword", tt: "Warrior Weapon - Sword (2H)", ty: ["Warrior", "Weapon"],
                 kw: [], tx: "", power: 4, def: null, pitch: 0, cost: 0, gi: 0};
  P.fxReset();
  let g = H.state({name: "Boltyn", res: 9, ap: 3, hand: [mk("Edict of Steel", 1, "ed1")], gear: [sword], counters: {},
                   deck: [{uid: "d1", name: "T"}]}, {name: "Them", deck: [{uid: "d2", name: "T2"}]},
                  {actor: 0, turnPlayer: 0, seed: "sharp", turn: 4});
  g = J.reduce({...g, phase: "action", step: "layer", priority: 0, passed: []}, {t: "play", uid: "ed1", from: "hand"}, 0).state;
  assert.equal((g.sides[0].counters.sw1 || {}).pow, 1, "one +1{p} counter on the sharpened sword");
  const out = E.beginEndPhase({...g, phase: "end"}, 0).game;
  assert.equal((out.sides[0].counters.sw1 || {}).pow || 0, 0, "removed at the beginning of the end phase");
});
