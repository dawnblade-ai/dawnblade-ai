/* ======================================================================
   THE ANSWERS TO A DECLARATION, AT INSTANT SPEED (v5.70)

   Ice Fusion's reveal and Ice Eternal's X are declared before a play is paid.
   A card a GRANT frees to instant speed (Iyslander's blue non-attack actions
   from the arsenal) reaches `effects.playAtSpeed` with its answers riding on
   the state; these drive that body. The classic board's own doors were drilled
   here until R4a (docs/archive/RELICS.md); at the table the question is judge.maybeFuse's.
   ====================================================================== */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const P = require("../engine/parser.js");
const H = require("./helpers/judged.js");

const skip = !H.hasDb() && "no cached card database";
const EFX = fs.readFileSync(path.join(__dirname, "..", "engine", "effects.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/* ---- fixtures -------------------------------------------------------- */
const fuel = (n, pitch) => ({name: "Fuel" + n, uid: "F" + n, pitch: pitch || 3, power: null, def: 2, cost: 0,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []});
/* a cost-0 ACTION for Brain Freeze to find in the opponent's hand */
const cheap = {name: "Cheap Action", uid: "CH", pitch: 1, power: null, def: 0, cost: 0,
  tt: "Generic Action", ty: ["Generic", "Action"], tx: "", kw: []};
const card = (nm, p, uid) => ({...H.card(nm, p), uid});
/* THE OPPONENT'S TURN: seat 0 holds priority in `foeturn`. */
const foeTurn = (mine, theirs) => ({
  ...H.state(Object.assign({res: 0, ap: 0}, mine), Object.assign({res: 0}, theirs || {}),
    {actor: 0, turnPlayer: 1}), mode: "foeturn", pend: null});
const play = (g, c, from, o) => H.fx(g, (f, n) => f.playAtSpeed(n, c, from, o));
const frost = sd => (sd.board || []).filter(b => b && b.card && b.card.name === "Frostbite").length;


test("a revealed card is kept out of the pitch", {skip}, () => {
  H.db();
  const ie = card("Ice Eternal", 3, "IE"), cs = card("Cold Snap", 3, "CS");
  const spare = {...foeTurn({arsenal: ie, hand: [cs, fuel(1)]}), _x: 1};
  /* the cheaper card to spend is the revealed one (it is the pool's lowest by value) */
  const g = {...spare, _fuseUid: "CS"};
  const out = play(g, ie, "arsenal", {window: "instant"});
  assert.equal(out.why, null);
  assert.ok(out.game.sides[0].hand.some(c => c.uid === "CS"), "the revealed card was pitched to pay");
  assert.ok(out.game.sides[0].pitch.some(c => c.uid === "F1"), "the other card paid");
});


/* ---- WHAT THE ANSWERS DO (driven, as the doors call it) --------------- */

test("X at instant speed mints X Frostbites; unasked it mints none", {skip}, () => {
  H.db();
  const ie = card("Ice Eternal", 3, "IE");
  const mk = () => foeTurn({arsenal: ie, hand: [fuel(1), fuel(2), fuel(3)]});
  const asked = play({...mk(), _x: 2, _fuseUid: null}, ie, "arsenal", {window: "instant"});
  assert.equal(asked.why, null);
  assert.equal(frost(asked.game.sides[1]), 2, "X = 2 declared, and two Frostbites were not created");
  assert.equal(asked.game.sides[0].pitch.length, 2, "X = 2 costs 4: two blues pitched");
  /* the old behaviour, which is the record's measurement: no declaration, no tokens */
  const unasked = play(mk(), ie, "arsenal", {window: "instant"});
  assert.equal(frost(unasked.game.sides[1]), 0, "an undeclared X is inert, never free (v2.04)");
  /* X = 0 declined is legal and free */
  const zero = play({...mk(), _x: 0, _fuseUid: null}, ie, "arsenal", {window: "instant"});
  assert.equal(frost(zero.game.sides[1]), 0);
  assert.equal(zero.game.sides[0].pitch.length, 0, "X = 0 pays nothing");
});

test("a revealed Ice card fuses Ice Eternal at instant speed; declining gives no rider", {skip}, () => {
  H.db();
  const ie = card("Ice Eternal", 3, "IE"), cs = card("Cold Snap", 3, "CS");
  const mk = () => foeTurn({arsenal: ie, hand: [cs, fuel(1), fuel(2)]});
  const lifeOf = g => g.sides[1].hp;
  const base = lifeOf(mk());
  /* FUSED: "deal arcane damage to that hero equal to the number of Frostbites
     they control" — two of them, so two damage */
  const fused = play({...mk(), _x: 2, _fuseUid: "CS"}, ie, "arsenal", {window: "instant"});
  assert.equal(fused.why, null);
  assert.equal(frost(fused.game.sides[1]), 2);
  assert.equal(base - lifeOf(fused.game), 2, "the fused rider did not land");
  assert.ok(fused.game.sides[0].hand.some(c => c.uid === "CS"), "revealing moves nothing");
  /* DECLINED: the same play with `null` answers the same question */
  const plain = play({...mk(), _x: 2, _fuseUid: null}, ie, "arsenal", {window: "instant"});
  assert.equal(frost(plain.game.sides[1]), 2);
  assert.equal(base - lifeOf(plain.game), 0, "declining the reveal still fused the card");
});

test("Brain Freeze, a fusion card with no X, is fused the same way from the hand on their turn", {skip}, () => {
  H.db();
  const bf = card("Brain Freeze", 3, "BF"), cs = card("Cold Snap", 3, "CS");
  const mk = () => foeTurn({hand: [bf, cs]}, {hand: [{...cheap}]});
  const decks = g => g.sides[1].deck.map(c => c.uid);
  const fused = play({...mk(), _fuseUid: "CS"}, bf, "hand", {window: "instant"});
  assert.equal(fused.why, null);
  assert.ok(!fused.game.sides[1].hand.some(c => c.uid === "CH"), "the cost-0 action stayed in their hand");
  assert.equal(decks(fused.game)[0], "CH", "and went on top of their deck");
  const plain = play({...mk(), _fuseUid: null}, bf, "hand", {window: "instant"});
  assert.ok(plain.game.sides[1].hand.some(c => c.uid === "CH"), "an unfused Brain Freeze moved their card");
});

test("the declarations are spent: a played card leaves neither answer on the state", {skip}, () => {
  H.db();
  const ie = card("Ice Eternal", 3, "IE"), cs = card("Cold Snap", 3, "CS");
  const g = {...foeTurn({arsenal: ie, hand: [cs, fuel(1), fuel(2)]}), _x: 2, _fuseUid: "CS"};
  const out = play(g, ie, "arsenal", {window: "instant"});
  assert.equal(out.why, null);
  assert.equal(out.game._x, undefined, "the next X card would be played at this one's X, unasked");
  assert.equal(out.game._fuseUid, undefined, "the next fusion card would be fused as this one was, unasked");
});


test("`playAtSpeed` spends the answers and keeps a revealed card out of the pitch", () => {
  const a = EFX.indexOf("const playAtSpeed = (s, c, from, o) =>");
  const body = EFX.slice(a, EFX.indexOf("function applyArsGrant", a));
  assert.match(body, /delete n\._addPaid; delete n\._x; delete n\._fuseUid;/);
  assert.match(body, /autoPitch\(s, cost \+ extra, s\._fuseUid != null \? \[c\.uid, s\._fuseUid\] : \[c\.uid\]\)/);
});
