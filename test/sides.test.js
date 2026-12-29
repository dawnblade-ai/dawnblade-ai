/* The sides[] shape (roadmap item 1). Three things are guarded here:

   1. the bridge between a flat state and the two-sided shape is LOSSLESS;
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
  const meta = new Set(S.META), fields = S.SIDE_FIELDS.filter(f => !meta.has(f)), hits = new Set();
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

/* ---- the migrated half ----------------------------------------------
   NATIVE claims what lives on sides[]. Now that the migration is complete
   it is simply SIDE_FIELDS, and makeSide is what produces them — so pin
   NATIVE to the factory's real output rather than to a source literal. */
test("NATIVE matches what makeSide actually builds, for both seats", () => {
  for(const i of [0,1])
    assert.deepEqual(S.NATIVE[i].slice().sort(),
                     Object.keys(S.makeSide({id:i})).sort());
});

test("both seats carry an identical field set", () => {
  assert.deepEqual(S.NATIVE[0].slice().sort(), S.NATIVE[1].slice().sort());
});

test("NATIVE only ever claims real side fields", () => {
  for(const i of [0,1]) for(const f of S.NATIVE[i])
    assert.ok(S.SIDE_FIELDS.indexOf(f) >= 0, `NATIVE[${i}] claims unknown field ${f}`);
});

test("a field is either migrated or flat, never both", () => {
  const nat0 = new Set(S.NATIVE[0]), nat1 = new Set(S.NATIVE[1]);
  for(const f of Object.values(S.P_MAP))
    assert.ok(!nat0.has(f), `${f} is claimed as both native and flat for the player`);
  for(const f of Object.values(S.O_MAP))
    assert.ok(!nat1.has(f), `${f} is claimed as both native and flat for the opponent`);
});

test("no field is claimed by two owners at once", () => {
  for(const k of Object.keys(S.P_MAP)){
    assert.equal(S.O_MAP[k], undefined, `${k} is claimed by both sides`);
    assert.ok(S.GAME_KEYS.indexOf(k) < 0, `${k} is both per-side and shared`);
  }
  for(const k of Object.keys(S.O_MAP))
    assert.ok(S.GAME_KEYS.indexOf(k) < 0, `${k} is both per-side and shared`);
});

test("every mapped field actually exists on a side", () => {
  const side = S.makeSide({});
  for(const [flat, field] of Object.entries(S.P_MAP))
    assert.ok(field in side, `P_MAP ${flat} -> ${field} is not a side field`);
  for(const [flat, field] of Object.entries(S.O_MAP))
    assert.ok(field in side, `O_MAP ${flat} -> ${field} is not a side field`);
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

/* A flat state carrying a distinct sentinel in every legacy field. */
function sentinelFlat(){
  const flat = {};
  let n = 0;
  for(const k of Object.keys(S.P_MAP)) flat[k] = "P:" + k + ":" + (n++);
  for(const k of Object.keys(S.O_MAP)) flat[k] = "O:" + k + ":" + (n++);
  for(const k of S.GAME_KEYS)          flat[k] = "G:" + k + ":" + (n++);
  /* the already-migrated half rides along as sides[] */
  flat.sides = [0,1].map(i => {
    const seat = {};
    for(const f of S.NATIVE[i]) seat[f] = "N" + i + ":" + f + ":" + (n++);
    return seat;
  });
  return flat;
}

test("bridge: flat -> sides -> flat is lossless", () => {
  const flat = sentinelFlat();
  const back = S.fromSides(S.toSides(flat));
  assert.deepEqual(back, flat);
});

test("bridge: nothing lands in the wrong seat", () => {
  const flat = sentinelFlat();
  const g = S.toSides(flat);
  for(const [k, f] of Object.entries(S.P_MAP)) assert.equal(g.sides[0][f], flat[k], k);
  for(const [k, f] of Object.entries(S.O_MAP)) assert.equal(g.sides[1][f], flat[k], k);
  for(const k of S.GAME_KEYS)                  assert.equal(g[k], flat[k], k);
});

test("bridge: an unclassified key is reported, never silently dropped", () => {
  const g = S.toSides({...sentinelFlat(), somethingBrandNew: 1});
  assert.deepEqual(g._unmapped, ["somethingBrandNew"]);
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

/* THE PROGRESS METER. Pinned deliberately: moving these numbers should be
   a visible, intentional edit to this drill, not a quiet drift.

   Two different questions, and they move at different times.

   COVERAGE — is the opponent a real side yet? Player 35 / opponent 16 of
   41. v2.15 did not move this and was not supposed to: migrating a field
   changes where it lives, not whether the opponent has it. v2.16 DID move
   it, 12 -> 16, by giving the dummy the four zones it never had — arsenal,
   pitch, banish, soul. Note the asymmetry runs both ways: the PLAYER is
   missing the six statuses only the dummy has ever carried. */
test("symmetry gap: coverage — how much of a hero each seat carries", () => {
  const gap = S.symmetryGap();
  /* 42 -> 41 in v2.74 and 41 -> 39 in v3.09, and all three departures are
     the same fact: `frost`, `rot` and `fra` were integers standing beside
     a token that is really an Aura on `board`, so each was a second source
     of truth for something the board already knew. The counts are derived
     now (`frostCount`, `frailtyCount`) or the token simply resolves
     (Bloodrot Pox). Nothing read `frost`; `fra` was never once SET.

     A field LEAVING is as deliberate an edit as one arriving — that is
     what this line is for, and the direction of travel is the point: the
     right number of bespoke per-token counters is zero.

     39 -> 40 AT v3.29, and this one ARRIVED. `nextTurn` holds effects
     armed against a side's NEXT turn — the crush riders that reach
     forward ("their first attack during their next turn gets -2{p}").
     It is not a per-token counter and it is not derivable from the
     board: the whole point is that it survives the moment `hist` is
     cleared for the incoming seat (CR 4.4.4), which is precisely when
     such an effect has to still be there.

     40 -> 41 AT v3.31, and it is `buffQ`'s twin. "Your next attack WITH 3
     OR LESS BASE {p} gets go again" was granted to any attack at all,
     because `gaNext` is a bare boolean spent by whatever comes next —
     right for the unqualified wording and strictly stronger than printed
     for the four cards that name a target. `gaNextQ` holds the qualified
     grants so an unmatched one WAITS rather than being spent, exactly as
     `buffQ` does beside `buffNext`. */
  /* 41 -> 42 AT v3.32, and it completes a family rather than starting
     one: `buffQ` holds qualified power, `gaNextQ` qualified go again, and
     `costOff` qualified cost. All three are single-shot grants that WAIT
     for the card the printed line names, and all three ask one qualifier
     reader. Seismic Surge is the pool's only printing of the third. */
  /* 42 -> 43 AT v3.37, the FOURTH of that family and the one that grants
     a WINDOW: `instantNextQ` holds Stir the Aetherwinds' "you may play
     your next Wizard non-attack action card this turn as though it were
     an instant". It is a DELIBERATE edit, like every move of this number.

     IT CARRIES ITS OWN AMP, which is what makes it a field rather than a
     flag. The card's two sentences are about the SAME card, and while the
     amp sat loose on `sd.amp` it leaked onto the next arcane from any
     card at all — driven, Stir's +1 landed on a Runeblade Defense
     Reaction. Cindering Foresight keeps the bare `amp` because it really
     does print "THE NEXT CARD you play this turn". */
  /* 43 -> 44 AT v3.48, DELIBERATELY. `heroTapped` is a tapped HERO, and it
     had to be its own field rather than another `weaponUsed` key: that map
     records "this ability was USED", which is a per-turn allowance cleared
     at the turn boundary, while a tap is a STATE only the controller's
     untap step lifts (CR 4.4.3d). The two coincide for a hero's own
     ability and come apart the moment an OPPONENT taps you — which is the
     whole of what the ruling (user, 2026-08-25) says a tapped hero means. */
  /* 48 -> 50 AT v4.07, and the pair arrives together for one reason.
     Every printed prevention in this pool says "THIS TURN" and the
     prevention pools NEVER EXPIRED, so an unspent ward followed its
     controller into every later turn of the game — stronger than printed,
     and invisible to the one-sided fairness sweep. `wardTurn`/`awdTurn`
     record how much of each pool was granted for the turn, so the end
     phase can take back exactly that and no more.

     THEY ARE NOT A SECOND POOL. Nothing spends them; `preventDamage`
     reads the total. They exist because `ward` has TWO sources with
     different windows — a one-shot prevention, and an aura's printed
     `Ward N`, whose window is the open aura-ward ruling. Sweeping the
     pool whole would decide that ruling by accident. */
  /* 50 -> 51 AT v4.19, DELIBERATELY. `dracChain` is the STANDING twin of
     `dracNext`, and the two are separate records because they are two
     separate printed rules: "your NEXT attack this combat chain is
     Draconic" (Brand with Cinderclaw) is SPENT by the attack that takes
     it, and "your ATTACKS are Draconic this combat chain" (Enflame the
     Firebrand) is never spent and covers every attack in the window.

     v3.87's standing-vs-single-shot split, and getting it backwards is
     wrong in both directions — v4.06 had to BUILD the spend for
     `dracNext` after a standing read made every later attack Draconic.
     Folding them into one field would re-open that in the other
     direction, and it compounds: `dracLinks` feeds Fai's discount, every
     `dracN` gate and Mounting Anger's banish bound. */
  /* 51 -> 50 AT v4.26, DELIBERATELY. `fatigue` is retired: declared in
     SIDE_FIELDS, shipped down the wire, and READ AND WRITTEN BY NOTHING,
     ever. It is `rune`'s shape (v3.82) one invented rule over — the
     trainer's deck-out loss set `game.over` and never touched this
     field, so the name announced a rule CR 4.5.3 does not have AND was
     not the thing implementing it. Dead rules STATE is worse than dead
     code elsewhere: it reads as a rule somebody can reach.

     A FIELD LEAVING IS AS DELIBERATE AN EDIT AS ONE ARRIVING (v3.29).

     50 -> 51 AT v4.41, IN THE OTHER DIRECTION. `hitNext` arrives: the
     delayed on-hit grant Burn Up // Shock and Banneret of Salvation
     print. It is a genuinely new record because no existing field can
     hold it — every other single-shot grant is spent by the next attack
     that MATCHES, at declaration, and this one waits for a HIT. Read as
     a bare `buffQ` entry (v3.34) it was spent by an attack that missed
     and lost.

     51 -> 52 AT v4.44. `ctrEnd` arrives: Glisten's second sentence, a
     DELAYED TRIGGER that removes every +1{p} counter from the weapons
     its controller holds at the beginning of their own end phase. It
     cannot ride on the permanents the way sharpen's wipe does (v3.66),
     because the printed subject is *"weapons you control"* evaluated
     WHEN THE TRIGGER FIRES — a weapon equipped afterwards is inside it
     and a counter Glisten never placed comes off. So the schedule
     belongs to the SIDE, and it ACCUMULATES: two Glistens are two
     printed sentences. */
  /* 52 -> 53 AT v5.53. `dracCard` arrives: Fealty's "the next CARD you play
     THIS TURN is Draconic" — `dracNext`'s and `dracChain`'s third sibling,
     because the printed words differ on both the taker and the window.
     53 -> 54 AT v7.31. `askPitch`: a person's seat is asked its pitch order at the end phase's (c) (CR 4.4.3c).
     54 -> 55 AT v7.80. `shuf`: the owner-private shuffle stream (M13 S3c, build.js `withShuf`). */
  assert.equal(gap.fields, 55);   /* +buffQ v2.30, -frost v2.74, -rot -fra v3.09, +nextTurn v3.29, +gaNextQ v3.31, +costOff v3.32, +instantNextQ v3.37, +heroTapped v3.48, +defCapNext v3.64, +wardRider v3.67, +defActionBuff v3.78, -rune v3.82, +atkBuff v3.87, +defMod v3.89, +wardTurn +awdTurn v4.07, +dracChain v4.19, -fatigue v4.26, +hitNext v4.41, +ctrEnd v4.44, -wardRider +wardNext v5.06, +dracCard v5.53 */
  assert.equal(gap.player.length, 55);
  assert.equal(gap.opponent.length, 55);
  assert.deepEqual(gap.missingForPlayer, []);
  assert.equal(gap.missingForOpponent.length, 0);
});

/* MIGRATION — how much has moved onto sides[] already. Both seats now carry
   the same ten zone/life fields natively; `flatRemaining` is the number that
   must reach zero, and it is counters and statuses from here on. */
test("symmetry gap: migration — what has moved onto sides[]", () => {
  const gap = S.symmetryGap();
  assert.equal(gap.nativeForPlayer.length, 55);   /* … +heroTapped v3.48, +defCapNext v3.64, +wardRider v3.67, +defActionBuff v3.78, -rune v3.82, +atkBuff v3.87, +defDebuff v3.89, +wardTurn +awdTurn v4.07, +dracChain v4.19, -fatigue v4.26, +hitNext v4.41, +ctrEnd v4.44, -wardRider +wardNext v5.06, +dracCard v5.53 */
  assert.equal(gap.nativeForOpponent.length, 55);
  assert.equal(gap.flatRemaining, 0, "the migration is complete — nothing left flat");
});

test("symmetry gap: between them the two seats account for every field", () => {
  const gap = S.symmetryGap();
  const union = new Set([...gap.player, ...gap.opponent]);
  assert.equal(union.size, gap.fields);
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
