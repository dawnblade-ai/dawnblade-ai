/* The sides[] shape (roadmap item 1). Three things are guarded here:

   1. both seats get one shape, whole;
   2. every top-level key a REAL GAME ever carries is CLASSIFIED: a game key
      (GAME_KEYS) or `sides`. A new field added to the judge without a home
      fails this drill, which is the whole point; and
   3. no per-side field is ever written on the game object, where the side
      keeps its stale value and the write silently does nothing (five real
      bugs in v2.18).

   Until v9.65 2 and 3 were scans of the classic board's source. They are now
   asked of every state of five self-played games on the engine play.html
   runs. SABOTAGE: a stray key, or `hp`, spread onto the state in
   judge.reduce -> red. */
const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../engine/sides.js");
const GM = require("./helpers/uigames.js");

const skip = GM.skip;
/* every state those games pass through, the deal first */
let _states = null;
const states = () => _states || (_states = GM.games().flatMap(g => [g.g0, ...g.steps.map(e => e.next)]));

test("the games are real ones, and what a hero carries stands on a side", {skip}, () => {
  const all = states(); assert.ok(all.length > 500, "fixture: " + all.length + " states");
  assert.ok(GM.games().every(g => g.end.over), "fixture: each was played to its end");
  const keys = Object.keys(all[0]); assert.ok(keys.length > 20, `only ${keys.length} keys`);
  for(const k of ["sides", "turn", "over", "phase", "chain"]) assert.ok(k in all[0], `expected ${k} on a dealt game`);
});

/* the judge's own, beside sides.js's list. A new one here is a new thing on the wire (WIRE_V) and something each seat may or may not see (view.js) */
const JUDGE_KEYS = ["phase", "step", "priority", "passed", "turnPlayer", "firstPlayer", "round", "tokSeq", "chainCards", "arsenalFor", "pitchFor", "endHold", "askPitch"];
test("every top-level key of a real game is classified, at every step", {skip}, () => {
  const loose = new Set(), known = new Set(["sides", ...S.GAME_KEYS, ...JUDGE_KEYS]);
  /* `_name` is a resolution's own scratch, gone when it ends */
  for(const st of states()) for(const k of Object.keys(st)) if(!known.has(k) && !/^_/.test(k)) loose.add(k);
  assert.deepEqual([...loose], [], "unclassified state fields — give each a home on a side, in GAME_KEYS, or here on purpose");
  const last = GM.games().map(g => g.end); for(const g of last) assert.deepEqual(Object.keys(g).filter(k => /^_/.test(k) && Array.isArray(g[k]) === false && g[k] && g[k].uid), [], "a scratch card is left on a finished game");
});

test("no per-side field is ever written onto the game object", {skip}, () => {
  const meta = new Set(["id", "name", "hero", "heroKey", "maxHp", "baseInt"]), fields = S.SIDE_FIELDS.filter(f => !meta.has(f)), hits = new Set();
  /* the flat names of the shape before v2.18, too */
  const flat = ["myHP", "myInt", "dHP", "dDeck", "dHand", "dGrave", "dGear", "dBoard", "dFrost", "dMarked", "dFatigue", "dBlockedHand", "dIntimidated"];
  for(const st of states()) for(const f of fields.concat(flat)) if(f in st) hits.add(f);
  assert.deepEqual([...hits], [], "these write a side field onto the game object — use a side's own patch (withSide, actMut, foeMut)");
});

/* THE HEADLINE: both seats are built by the same factory, so neither is a stub: a seat never holds a field the other has no place for */
test("both seats of a real game are makeSide's, whole, from the deal to the end", {skip}, () => {
  const made = Object.keys(S.makeSide({id: 0}));
  for(const st of states()) for(const i of [0, 1]){ const sd = st.sides[i]; assert.equal(sd.id, i); for(const f of made) assert.ok(f in sd, `seat ${i} lost ${f} on turn ${st.turn}`); }
});

test("makeSide builds every declared field, for either seat", () => {
  for(const id of [0,1]){
    const s = S.makeSide({id});
    for(const f of S.SIDE_FIELDS) assert.ok(f in s, `side ${id} is missing ${f}`);
    assert.equal(s.id, id);
  }
});

test("the two sides are structurally identical — that is the whole point", () => {
  assert.deepEqual(Object.keys(S.makeSide({id:0})).sort(),
                   Object.keys(S.makeSide({id:1})).sort());
});

test("withSide patches one seat and leaves the other alone", () => {
  const g = S.makeGame({});
  const n = S.withSide(g, 1, {hp: 42});
  assert.equal(n.sides[1].hp, 42);
  assert.equal(n.sides[0].hp, 20);
  assert.equal(g.sides[1].hp, 20, "the original state was mutated");
  assert.notEqual(n.sides, g.sides, "sides array should be a fresh copy");
});

test("withSide accepts a function patch", () => {
  const n = S.withSide(S.makeGame({}), 0, s => ({...s, hp: s.hp - 3}));
  assert.equal(n.sides[0].hp, 17);
});

/* THE COUNT IS PINNED ON PURPOSE: a field that arrives or leaves is a decision (wire.js, report.js and view.js must hear of it), never a
   drift. What each field is for stands beside it in `makeSide` and SIDE_FIELDS; a count the board already knows is derived, never a field
   (frost, rot, fra, rune and fatigue were, and left). */
test("a hero carries 61 fields, and one that comes or goes is a decision", () => {
  assert.equal(S.SIDE_FIELDS.length, 61);
  assert.equal(new Set(S.SIDE_FIELDS).size, 61, "no field twice");
  assert.deepEqual(Object.keys(S.makeSide({id: 0})).sort(), S.SIDE_FIELDS.slice().sort(), "a side holds these fields and no others");
});

/* ---- THE DERIVED COUNTS HAVE NO STORED TWIN (v3.82) -------------------
   CLAUDE.md has said since v2.23 that "there is no `sd.rune` field any
   more — a drill would fail if one came back". BOTH HALVES WERE FALSE:
   the field was still declared in `makeSide` and still shipped down the
   wire, and no such drill existed. It was read by NOTHING for sixty
   versions, and `sides.js`'s own comment cited it as an example of a
   field already retired while the line two below still declared it.

   Dead rules STATE is worse than dead code elsewhere — it reads as a rule
   somebody can reach, and a comment was reasoning from this one. This is
   the drill that claim promised. */
test("a token whose count is DERIVED keeps no stored field", () => {
  const S = require("../engine/sides.js");
  const P = require("../engine/parser.js");
  const side = S.makeSide();
  for(const [field, reader] of [["rune", "runeCount"], ["frost", "frostCount"],
                                ["rot", null], ["fra", "frailtyCount"]]){
    assert.ok(S.SIDE_FIELDS.indexOf(field) < 0,
      "`" + field + "` is derived off the board — a bare integer beside it is a "
      + "second source of truth for the same fact");
    assert.ok(!(field in side), "`" + field + "` must not be declared by makeSide either");
    if(reader) assert.equal(typeof P[reader], "function",
      "…and the reader that replaced it must exist: parser." + reader);
  }
  const wire = require("fs").readFileSync(__dirname + "/../engine/wire.js", "utf8");
  assert.doesNotMatch(wire, /"rune"/, "and it must not ship down the wire");
});

/* ---- A FIELD THAT NAMES A RULE THAT DOES NOT EXIST (v4.26) ------------
   `fatigue` is the same shape one step further out. The four above are
   second sources of truth for a fact the board already knows; this one
   was a second source of truth for a LOSS CONDITION CR 4.5.3 does not
   have — and it was not even that, because the trainer's invented loss
   set `game.over` and never touched the field. Declared in SIDE_FIELDS,
   shipped down the wire, and READ AND WRITTEN BY NOTHING, ever.

   BOTH HALVES, or the drill is satisfied by a field that is merely
   undeclared while the invented rule is still being enforced. */
test("a retired field stays retired, and the rule it named stays gone", () => {
  const S = require("../engine/sides.js");
  const side = S.makeSide();
  assert.ok(S.SIDE_FIELDS.indexOf("fatigue") < 0,
    "`fatigue` is back in SIDE_FIELDS — it names a loss condition CR 4.5.3 " +
    "does not have, and nothing has ever read it");
  assert.ok(!("fatigue" in side), "…and makeSide must not declare it either");
  const wire = require("fs").readFileSync(__dirname + "/../engine/wire.js", "utf8");
  assert.doesNotMatch(wire, /"fatigue"/, "…and it must not ship down the wire");
  /* THE SECOND HALF, the rule: an empty deck loses nobody the game. `test/approx.test.js` and `test/stalemate.test.js` drive it. */
});
