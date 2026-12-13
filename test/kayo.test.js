/* ============================================================
   KAYO — the "6 or more {p}" engine.

   Kayo's deck is one mechanic wearing three sets of words, and until
   v2.55 the engine got all three wrong in ways no tool here could see.

   CLAUSE 2 — "Attack action cards you own get +1{p} while they are in
   any zone other than the combat chain." The combat chain is where an
   attack STRIKES, so this is deliberately NOT a damage buff: it is a
   THRESHOLD rule. 22 of the 47 deck cards print 6 or more; 23 more are
   attack actions printing exactly 5 — and those 23 are precisely the
   pitch-2 and pitch-3 cards you pitch for resources. Without the clause
   the pitch-zone checks essentially never fire and the hero does
   nothing. RULING (user, 2026-08-08): every 6+ check reads the buffed
   value, the strike reads the printed one.

   THE DISCARD — "draw a card then discard a random card" parsed to
   `[["draw",1]]`. The discard was silently deleted, so the cards drew
   for free, and the riders that ask "if a card with 6 or more {p} is
   discarded THIS WAY" then read the whole graveyard instead. Since an
   attack card is put into the graveyard AT DECLARATION, that made the
   condition satisfiable by any 6-power attack already played — and by
   the attacking card itself.

   Assertions here are on HANDS, ZONES and NUMBERS. Two v2.45 bugs lived
   under drills that read the log while the engine did the wrong thing.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const P = require("../engine/parser.js");
const C = require("../engine/cards.js");
const H = require("./helpers/judged.js");
const J = H.J;
const B = require("../engine/build.js");
const GM = require("../engine/game.js");
const RNG = require("../engine/rng.js");
const E = require("../engine/effects.js");
const { loadData } = require("./helpers/extract.js");

const skip = !H.hasDb() && "no cached card database";
/* ONE DATABASE, AND IT IS REGISTERED WITH THE JUDGE. `effectsFor` reaches
   the card records through `judge.setDb`, not through a context key, so a
   file holding its own copy builds a context whose `db` is EMPTY — and an
   empty db does not throw, it refuses in a log line. Clause 3's Might
   token then resolves to nothing and the drill reads a bare board. */
const DB = () => H.db();

const W = loadData();
const kayoHero = () => W.HEROES.find(h => h.k === "kayo");
const kayoDeck = () => GM.parseDeck(W.DECKS.kayo);
const kayoBuild = () => B.buildSideDefault(kayoHero(), kayoDeck(), DB(), RNG.make("kayo"), {n: 0}).b;
const card = nm => {
  const e = kayoDeck().deck.find(x => x.name === nm) || kayoDeck().gear.find(x => x.name === nm);
  return C.resolveEntry(DB(), e, "SKA");
};

/* ---- CLAUSE 2 --------------------------------------------------------- */

test("clause 2 is read off the hero's PRINTED text, with its own number", {skip}, () => {
  const b = kayoBuild();
  assert.equal(b.atkPowOffChain, 1,
    "the +1 must come from the printed clause, not from a constant in the engine");
  assert.equal(b.mightOnFirst6Discard, true, "clause 3 is read too");
});

test("clause 2 lifts a printed-5 ATTACK ACTION to 6 for a threshold", {skip}, () => {
  const b = kayoBuild();
  const backhand = card("Unexpected Backhand");          // pitch 3, printed power 5
  assert.equal(+backhand.power, 5, "fixture drifted — Unexpected Backhand should print 5");
  assert.equal(P.zonePow(backhand, b), 6);
  assert.equal(P.pow6(backhand, b), true, "a printed 5 counts as 6 while off the chain");
  /* and WITHOUT the hero it is still a 5 — the buff belongs to Kayo, not
     to the card, so nothing may bake it into the card itself */
  assert.equal(P.pow6(backhand, null), false);
  assert.equal(P.pow6(backhand, {atkPowOffChain: 0}), false);
});

test("clause 2 does NOT lift a Block — it says ATTACK ACTION cards", {skip}, () => {
  const b = kayoBuild();
  const tom = card("Test of Might");
  assert.ok(!P.isAtkActionCard(tom), "Test of Might is a Block, not an attack action");
  assert.equal(P.zonePow(tom, b), tom.power == null ? 0 : +tom.power,
    "a Block gets nothing from a clause about attack action cards");
});

/* THE CENSUS, pinned. A number moving here should be a deliberate edit —
   it is the difference between the deck's engine being on and off. */
test("clause 2 turns 22 of Kayo's 47 deck cards into 45", {skip}, () => {
  const b = kayoBuild(), d = kayoDeck();
  let printed = 0, effective = 0, total = 0;
  for(const e of d.deck){
    const c = C.resolveEntry(DB(), e, "SKA");
    total += e.q;
    if((c.power != null ? +c.power : 0) >= 6) printed += e.q;
    if(P.pow6(c, b)) effective += e.q;
  }
  assert.equal(total, 47, "Kayo's deck is 47 cards");
  assert.equal(printed, 22, "printed 6-or-more");
  assert.equal(effective, 45, "with clause 2 — the two that stay out are the Test of Might copies");
});

/* THE STRIKE IS UNAFFECTED. This is the half of the clause that is easiest
   to get wrong in the generous direction, and generous is the direction
   that steals games. */
test("clause 2 never reaches the damage path", {skip}, () => {
  const efx = fs.readFileSync(path.join(__dirname, "..", "engine", "effects.js"), "utf8");
  /* Keyword-matching the LINE was too blunt: it flagged a log string that
     happens to contain the word "dealt", and a `zonePow` reading a card in
     the defender's HAND — a perfectly legal threshold. What actually
     matters is narrower and checkable: zonePow must never feed a value that
     BECOMES damage. So look for it on the left of an assignment to one of
     the quantities that do. */
    const offenders = efx.split("\n").filter(l => {
    if(!/zonePow\(/.test(l)) return false;
    const code = l.replace(/`[^`]*`/g, '""');        // drop template strings
    if(!/zonePow\(/.test(code)) return false;         // it was only in a log line
    return /(?:total|_condSelf|lastDmg|\.hp)\s*[-+]?=/.test(code)
        || /\bdmg\s*=/.test(code);
  });
  assert.deepEqual(offenders, [],
    "zonePow feeds a damage quantity. It is a THRESHOLD value: the combat chain is " +
    "exactly the zone Kayo's clause 2 excludes, so an attack strikes for its PRINTED " +
    "power. A 6 that hits for 7 is the direction that steals games.");

  /* And the positive half, so the drill cannot pass by finding nothing:
     the strike total must still be built from the card's printed power. */
  assert.match(efx, /let total = base \+ bonus;/,
    "execute still builds the strike from the card's printed base plus its bonuses");
});

/* ---- THE DISCARD ------------------------------------------------------ */

test("the parser reads BOTH halves of draw-then-discard", {skip}, () => {
  for(const nm of ["Bare Fangs", "Wild Ride"]){
    const fx = P.fxParse(card(nm));
    assert.deepEqual(fx.ops.filter(o => o[0] === "draw" || o[0] === "discardRandom"),
      [["draw", 1], ["discardRandom", 1]],
      `${nm}: the discard is the COST of the draw — dropping it made the card strictly better than printed`);
  }
});

test('"discarded this way" is a different condition from "this turn"', {skip}, () => {
  const way = P.classifyClause("If a card with 6 or more {p} is discarded this way, it gets go again");
  assert.equal(way.cond, "discard6way",
    "the resolution-scoped wording asks about the discard this card just made");

  /* The TURN-scoped wording reaches the engine by two other routes and
     deliberately not through this one: Run Roughshod is a `playIf` gate,
     and Mandible Claw's rider is read where the weapon is activated. Both
     answer `had6ThisTurn`. What matters here is only that the two wordings
     never collapse into each other — collapsing them is what let an
     unrelated earlier discard satisfy a "this way" rider. */
  const turn = P.classifyClause("If you have discarded a card with 6 or more {p} this turn, this gets go again");
  assert.notEqual(turn && turn.cond, "discard6way",
    "the turn-scoped wording must NOT be read as the resolution-scoped one");

  /* `discardPow` since v4.90, carrying its printed threshold */
  assert.deepEqual([P.fxParse(card("Run Roughshod")).playIf.kind, P.fxParse(card("Run Roughshod")).playIf.n],
    ["discardPow", 6], "Run Roughshod's play gate is turn-scoped, and reads its number");
});

/* `had6ThisTurn` WAS a trainer closure (and a second hand-written copy in
   judge's context), so this drill pinned its SHAPE in the trainer's source.
   Since v4.90 it is ONE body in effects.js that both contexts hand to
   `execute`, so the property is DRIVEN instead — which says more than any
   pin of a line could. */
test("the turn-scoped check asks for a real discard — DRIVEN, one body", {skip}, () => {
  const E = require("../engine/effects.js");
  const b = kayoBuild();
  const big = {...H.card("Raging Onslaught", 1), uid: "g1"};
  assert.ok(P.zonePow(big, null) >= 6, "fixture: a 6+ power card");
  const at = (grave, o) => Object.assign({turn: 5, actor: 0, sides: [{grave}, {grave: []}], builds: [b, {}]}, o || {});
  assert.equal(E.had6ThisTurn(at([{...big, _gy: 5, _disc: true}])), true, "a 6-power card DISCARDED this turn");
  /* an attack reaches the graveyard at DECLARATION — counting the graveyard
     lets a played 6-power attack satisfy a discard condition, itself included */
  assert.equal(E.had6ThisTurn(at([{...big, _gy: 5}])), false, "it must require the _disc stamp");
  assert.equal(E.had6ThisTurn(at([{...big, _gy: 4, _disc: true}])), false, "and THIS turn's");
  /* effective power, so Kayo's clause 2 applies — a printed 5 counts */
  const five = {...card("Unexpected Backhand"), uid: "g2", _gy: 5, _disc: true};
  assert.equal(E.had6ThisTurn(at([five])), true, "Kayo's clause 2 lifts a printed 5");
  assert.equal(E.had6ThisTurn(at([five], {builds: [{}, {}]})), false, "and without his build it is a 5");
  /* the ACTOR's graveyard, never seat 0's */
  assert.equal(E.had6ThisTurn(at([], {actor: 1, sides: [{grave: [{...big, _gy: 5, _disc: true}]}, {grave: []}]})), false,
    "a rules question belongs to the ACTOR, not to seat 0");
  /* and both contexts hand THIS body to `execute` */
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const jd = fs.readFileSync(path.join(__dirname, "..", "engine", "judge.js"), "utf8");
  assert.match(html, /const had6ThisTurn = DawnEffects\.had6ThisTurn;/, "the trainer wrote its own copy again");
  assert.match(jd, /had6ThisTurn: E\.had6ThisTurn,/, "judge wrote its own copy again");
});

/* ---- THE OP ITSELF ---------------------------------------------------- */

/* THE BUILD LIVES ON THE STATE, WHERE `bAct` READS IT (v2.80).

   This file used to hand a build into a context literal, with `bAct` and
   `bFoe` both returning it — so no drill here could tell the two seats
   apart, and the one drill whose whole subject IS the distinction said so
   in a comment and asserted on the source instead. `judged.js` goes
   through judge's own `effectsFor`, where `bAct(g)` is `g.builds[actor]`
   and `bFoe(g)` is the other seat's. Pass `builds` and they differ. */
const game = (hand, o) => {
  o = o || {};
  const g = H.state({name: "kayo", hand}, {name: "kayo", hand: o.foeHand || []},
                    {seed: "disc", builds: o.builds || [kayoBuild(), {}]});
  return {...g, ...(o.over || {})};
};
const runOps = (g, ops, src) => H.runOps(g, ops, src);

test("discardRandom moves a card from HAND to GRAVEYARD, stamped as a discard", {skip}, () => {
  const b = kayoBuild();
  const hand = [card("Buckwild"), card("Smash Instinct")];
  const out = runOps(game(hand), [["discardRandom", 1]], "probe");
  assert.equal(out.sides[0].hand.length, 1, "one card left the hand");
  assert.equal(out.sides[0].grave.length, 1, "and reached the graveyard");
  assert.equal(out.sides[0].grave[0]._disc, true,
    "stamped _disc — without it a discard is indistinguishable from a card that was merely played");
  assert.equal(out.sides[0].grave[0]._gy, 2, "and turn-stamped");
});

test("discardRandom is SEEDED — same seed, same card", {skip}, () => {
  const b = kayoBuild();
  const hand = () => [card("Buckwild"), card("Smash Instinct"), card("Bear Hug")];
  const a = runOps(game(hand()), [["discardRandom", 1]], "p");
  const c = runOps(game(hand()), [["discardRandom", 1]], "p");
  assert.equal(a.sides[0].grave[0].name, c.sides[0].grave[0].name,
    "two peers and a replay must discard the same card");
  assert.ok(a.rng.n > 0, "the seeded stream was consumed, not Math.random");
});

test("Reincarnate discarded at random goes to the DECK BOTTOM, not the graveyard: a trigger met outside the arena (CR 1.7.4i)", {skip}, () => {
  const b = kayoBuild();
  const out = runOps(game([card("Reincarnate")]), [["discardRandom", 1]], "probe");
  assert.equal(out.sides[0].grave.length, 0, "it never reaches the graveyard — its own printed text says so");
  assert.equal(out.sides[0].deck.length, 1);
  assert.equal(out.sides[0].deck[0].name, "Reincarnate");
});

/* ---- THE WHOLE HERO, ON ONE TAP ---------------------------------------
   Every drill in this file measures one op, one clause or one number.
   This one plays a card. Bare Fangs is the right card because its single
   printed sentence exercises all three of Kayo's parts at once:

     "When this attacks, draw a card then discard a random card. If a card
      with 6 or more {p} is discarded this way, create a Might token."

   the draw, the discard that was silently deleted before v2.55, the
   `_disc` stamp that separates a discard from a card merely played, the
   6+ threshold clause 2 lifts, and clause 3's token. Driven through
   `judge.reduce`, so it is the line of play a player actually taps.
   ------------------------------------------------------------------- */

test("one tap of Bare Fangs runs the whole engine: draw, discard, threshold, token", {skip}, () => {
  const b = kayoBuild();
  const fangs = {...card("Bare Fangs"), uid: "bf1"};
  const buck  = {...card("Buckwild"), uid: "bk1"};       // printed 7 — over the bar
  const ride  = {...card("Wild Ride"), uid: "wr1"};
  assert.equal(+fangs.power, 6, "fixture drifted — Bare Fangs should print 6");

  let g = H.state({name: "Kayo", res: 9, hand: [fangs, buck], deck: [ride]},
                  {name: "Them"}, {actor: 0, turnPlayer: 0, seed: "kayo", builds: [b, {}]});
  g = {...g, phase: "action", step: "layer", priority: 0, passed: []};
  const out = J.reduce(g, {t: "play", uid: "bf1", from: "hand"}, 0);
  assert.equal(out.error, null, "the swing was refused: " + out.error);
  const n = out.state;

  assert.deepEqual(n.sides[0].hand.map(c => c.name), ["Wild Ride"],
    "the draw happened and the discard took the OTHER card — Buckwild was the only " +
    "candidate, so the seeded pick cannot be what makes this pass");
  assert.equal(n.sides[0].deck.length, 0, "and it came off the deck");

  assert.deepEqual(n.sides[0].grave.map(c => c.name), ["Buckwild"],
    "Bare Fangs itself is on the CHAIN, not in the graveyard — an attack that files itself " +
    "at declaration is the CARD-IN-TWO-ZONES the merge found");
  assert.equal(n.sides[0].grave[0]._disc, true, "the discard is stamped");
  assert.equal(n.sides[0].grave[0]._gy, n.turn, "and turn-stamped");

  assert.deepEqual(n.sides[0].board.map(e => e.card && e.card.name), ["Might"],
    "a 7-power card was discarded this way, so clause 3 pays out — and the token is " +
    "resolved from the database, which only happens because the db is registered with " +
    "the judge rather than held privately by this file");
});

test("under the bar, the same tap makes no token — the CONTROL", {skip}, () => {
  /* Without this the drill above passes just as well on an engine that
     mints a Might for any discard at all. A printed 3 is under the bar
     even for Kayo, whose clause 2 lifts it only to 4. */
  const b = kayoBuild();
  const fangs = {...card("Bare Fangs"), uid: "bf1"};
  const small = {name: "tiny", uid: "t1", pitch: 1, power: 3, cost: 0,
                 tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []};
  let g = H.state({name: "Kayo", res: 9, hand: [fangs, small],
                   deck: [{...card("Wild Ride"), uid: "wr1"}]},
                  {name: "Them"}, {actor: 0, turnPlayer: 0, seed: "kayo", builds: [b, {}]});
  g = {...g, phase: "action", step: "layer", priority: 0, passed: []};
  const n = J.reduce(g, {t: "play", uid: "bf1", from: "hand"}, 0).state;
  assert.deepEqual(n.sides[0].grave.map(c => c.name), ["tiny"], "it was still discarded");
  assert.deepEqual(n.sides[0].board, [], "but 3 is not 6, so nothing is created");
});

/* ---- THE TOKENS, AND CLAUSE 3 ----------------------------------------- */

/* THE SCHEDULE AND THE PAYLOAD, IN PRINTED ORDER (v3.07).

   This used to expect the payload ALONE — `[["buffNext",1]]` — which is
   what "At the start of your turn, destroy this, then your next attack
   this turn gets +1{p}" parsed to. The destroy was being swallowed by the
   generic temporal-prefix handler, so the card carried a payload with no
   schedule and reported `full`; the trainer papered over it by re-reading
   the raw printed line, and the table had no start-of-turn trigger at all.

   Expecting the schedule FIRST is the load-bearing half: `sweepArena`
   pays the ops that follow the destroy, which is what keeps an on-play
   static (Pyroglyphic Protection's `arcShield`) out of the payout. */
test("Might / Agility / Vigor each parse to a schedule AND a payload", {skip}, () => {
  const want = {Might: [["selfDestruct", "turn"], ["buffNext", 1]],
                Agility: [["selfDestruct", "turn"], ["gaNext"]],
                Vigor: [["selfDestruct", "turn"], ["res", 1]]};
  for(const [nm, ops] of Object.entries(want)){
    const tok = C.resolveEntry(DB(), {name: nm, p: 0, code: null, q: 1});
    assert.ok(tok.resolved, `${nm} must resolve from the database — never invent a token`);
    assert.deepEqual(P.fxParse(tok).ops, ops, `${nm}`);
    assert.equal(P.fxParse(tok).ops[0][0], "selfDestruct",
      `${nm}: the destroy must come FIRST — sweepArena pays what follows it`);
    assert.match(P.clean(tok.tx || ""), /at the start of your turn, destroy this/i);
  }
});

/* THE SCHEDULE IS A PURE FUNCTION NOW, SO DRIVE IT (v3.07).

   This drill used to read `newTurn` out of index.html and look for the
   printed trigger line, and its own comment said why: "the schedule is in
   `newTurn`, a closure inside Battle … the alternative is no check at
   all". That stopped being true when `sweepArena` moved the rule into
   `effects.js` — so the check is now a DRIVE, and the source scan that
   remains asserts the opposite of what it used to: that the trainer no
   longer carries a second description of the rule. */
test("a start-of-turn token is destroyed and pays out — driven", {skip}, () => {
  const E = require("../engine/effects");
  const H = require("./helpers/judged.js");
  H.db();
  const might = H.card("Might", 0);
  const sd = P.fxParse(might).ops[0][1];
  assert.equal(sd, "turn", "Might's own printed schedule");

  const g = H.state({board: [{card: might, kind: "token", spent: false, uid: might.uid, sd}]},
                    {}, {turn: 4});
  const out = E.sweepArena(g, 0, "turn");
  assert.deepEqual(out.game.sides[0].board, [], "the token leaves the arena");
  /* …and CEASES TO EXIST (v5.16). This line used to read "and lands in the
     graveyard" — QUEUE item 3's defect pinned as a rule (v3.13). */
  assert.deepEqual(out.game.sides[0].grave, [], "a token reaches no graveyard");
  assert.deepEqual(out.ops, [["buffNext", 1]],
    "and pays the ops AFTER the destroy — never the whole parse");
  assert.equal(g.sides[0].board.length, 1, "the input game is untouched");
});

test("the token mint stamps the token's own printed clock", {skip}, () => {
  const H = require("./helpers/judged.js");
  H.db();
  const g = H.state({}, {}, {turn: 2, tokSeq: 0});
  const n = H.runOps(g, [["token", "Might", 1, "self"]], "drill");
  assert.equal(n.sides[0].board.length, 1, "a Might was created");
  assert.equal(n.sides[0].board[0].sd, "turn",
    "an unstamped token is a permanent that never leaves — and for an Aura " +
    "token it also inflates every 'auras you control' count on the board");
});

test("neither board carries a second description of the sweep", {skip}, () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const efx = fs.readFileSync(path.join(__dirname, "..", "engine", "effects.js"), "utf8");
  /* The rule lives in effects.js and nowhere else. A board that re-reads
     the printed line to find these tokens is the second sweep coming
     back — which is how the table came to have neither. */
  /* COMMENTS STRIPPED ON BOTH — the claim is about code, and the comment
     that explains the rule necessarily quotes the printed line it stopped
     reading. Same reason the retired-picker drills strip before scanning. */
  const decomment = t => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.ok(!/at the start of your turn, destroy this/i.test(decomment(efx)),
    "effects.js works off the `sd` stamp, not off a re-read of the printed line");
  const live = decomment(html);
  assert.ok(!/\.board\s*\|\|\s*\[\]\)\.filter\(b\s*=>\s*\/at the start of your turn/i.test(live),
    "the trainer must not re-grow its own start-of-turn sweep");
  assert.ok(/DawnEffects\.sweepArena/.test(live),
    "the trainer reaches the shared sweep");
});

/* Slice to the END of the function, not a fixed byte count: adding the
   Beaten Trackers trigger pushed clause 3 past a hardcoded 900 and the
   drill started reporting a bug that was not there. */
const afterDiscardBody = () => {
  const efx = fs.readFileSync(path.join(__dirname, "..", "engine", "effects.js"), "utf8");
  const i = efx.indexOf("const afterDiscard");
  assert.ok(i > 0, "afterDiscard moved — re-anchor this drill");
  const j = efx.indexOf("\n  const runOps", i);
  assert.ok(j > i, "afterDiscard's end anchor moved");
  return efx.slice(i, j);
};

test("clause 3 is gated on the ACTION phase and latches once", {skip}, () => {
  const body = afterDiscardBody();
  assert.match(body, /phase !== "action"/,
    'RULING: "during each of your action phases" — an end-phase discard makes no Might');
  assert.match(body, /hist\.might6/, "and it must latch, so only the FIRST one fires");
  assert.match(body, /pow6\(/, "the 6+ test is the shared one, so clause 2 applies to it");
});

/* FOUND IN PLAY (v2.61): paying Rally the Coast Guard's discard cost to
   block on the OPPONENT'S turn minted a Might token. `phase === "action"`
   does not mean "your action phase" — in FaB the combat chain lives inside
   the TURN PLAYER's action phase, so while you defend against their swing
   the phase is still "action", just not yours. */
test("clause 3 requires YOUR OWN turn, not merely the action phase", {skip}, () => {
  const body = afterDiscardBody();
  assert.match(body, /turnPlayer !== actorOf\(n\)/,
    "a discard made while DEFENDING on the opponent's turn is still in an action phase — " +
    "the turn has to be the actor's own");

  /* and behaviourally, both ways round */
  const b = kayoBuild();
  const mine = game([card("Buckwild")]);
  mine.phase = "action"; mine.turnPlayer = 0;          // my turn
  const a = runOps(mine, [["discardRandom", 1]], "probe");
  assert.equal(a.sides[0].board.length, 1, "my own action phase makes Might");

  const theirs = game([card("Buckwild")]);
  theirs.phase = "action"; theirs.turnPlayer = 1;      // defending on their turn
  const c2 = runOps(theirs, [["discardRandom", 1]], "probe");
  assert.equal(c2.sides[0].board.length, 0,
    "blocking on their turn is still the action phase — but not YOUR action phase");
});

/* ---- BEATEN TRACKERS --------------------------------------------------- */

test("Beaten Trackers triggers only on a RANDOM discard — DRIVEN", {skip}, () => {
  const bt = card("Beaten Trackers");
  assert.match(P.clean(bt.tx || ""), /whenever you discard a random card with 6 or more \{p\}/i,
    "the card says RANDOM, and the hero ability does not");

  /* IT USED TO GREP `afterDiscard`'s SOURCE for `if(big && atRandom)`,
     and the reader moved into the parser at v3.93 — a source slice rots
     where a rule moves (v3.22, v3.28). Driving both events says the same
     thing about behaviour and cannot rot.

     THE TWO EVENTS ARE GENUINELY DIFFERENT. Kayo's own clause fires on
     ANY discard; this piece only on a random one, and reading them as one
     event hands out a free action point every time a cost is paid by
     choice. Both fixtures discard the SAME 6-power card, so only the
     randomness can be what separates them. */
  const gear = [card("Beaten Trackers")];
  const board = hand => { const g = game(hand); g.sides[0].gear = gear; g.phase = "action"; return g; };
  const big = () => card("Buckwild");

  const rnd = runOps(board([big()]), [["discardRandom", 1]], "probe");
  assert.equal((rnd.promptQ || []).length, 1, "a RANDOM discard of a 6+ offers the piece");

  const chosen = runOps(board([big()]), [["selfDiscard", 1]], "probe");
  assert.equal((chosen.promptQ || []).length, 0,
    "a discard BY CHOICE is a different event and offers nothing");
});

test("the trigger only fires when a random 6+ is actually discarded", {skip}, () => {
  const b = kayoBuild();
  const gear = [card("Beaten Trackers")];
  const withGear = hand => { const g = game(hand); g.sides[0].gear = gear; g.phase = "action"; return g; };

  /* a printed-3 card is under the bar even for Kayo — nothing should queue */
  const small = {name:"tiny", uid:"t1", pitch:1, power:3, cost:0,
    tt:"Generic Action - Attack", ty:["Generic","Action","Attack"], tx:"", kw:[]};
  const quiet = runOps(withGear([small]), [["discardRandom", 1]], "probe");
  assert.equal((quiet.promptQ || []).length, 0, "3 power is not 6 — no offer");

  /* a real 6+ discard offers the choice */
  const loud = runOps(withGear([card("Buckwild")]), [["discardRandom", 1]], "probe");
  assert.equal((loud.promptQ || []).length, 1, "a 6+ random discard offers the action point");
  /* IT IS A `pay` SHEET AS OF v3.93 — the same question every optional
     cost asks (pay or decline, and the rider resolves only if you pay),
     with the piece itself as the price. */
  assert.equal(loud.promptQ[0].tag, "pay");
  assert.equal(loud.promptQ[0].cost, 0, "the price is the piece, not resources");
  assert.equal(loud.promptQ[0].destroyUid, gear[0].uid, "and it names WHICH piece");
  assert.deepEqual(loud.promptQ[0].ops, [["ap", 1]], "the rider is the printed reward");

  /* THE THRESHOLD IS THE CARD'S OWN NUMBER, and until v3.93 it was a
     hardcoded 6 (`pow6`) behind a regex that matched `\d+` — so a piece
     printing 8 fired on a 6. Beaten Trackers is the pool's only record of
     the shape, so no pool fixture can tell a read number from a literal
     (v3.32, tenth outing); a synthetic printing 8 is what sees it. */
  const real = card("Beaten Trackers");
  const eight = {...real, name: "SYN-Trackers-8", uid: "gx",
    /* THE REAL PRINTED TEXT with one number changed — a synthetic that
       also rewrites the SENTENCE SHAPE tests the splitter rather than the
       threshold, and the first draft of this fixture did exactly that. */
    tx: (real.tx || "").replace("6 or more", "8 or more")};
  assert.equal(P.fxParse(eight).payCost.trigN, 8, "the parser reads the printed 8");

  /* ONE CARD, TWO THRESHOLDS — the only fixture that can be explained by
     the number being READ. It prints 6 and Kayo's clause 2 makes it 7 in
     every zone but the chain, so it clears a 6 and misses an 8.

     THE FIRST DRAFT USED BUCKWILD, WHICH PRINTS **7** — 8 under Kayo, so
     it met the sabotaged threshold honestly and the drill failed against
     a correct engine. Check your own fixture, tenth time. */
  const mid = {name: "SYN-six", uid: "s6", pitch: 1, power: 6, cost: 0,
    tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []};
  const at = piece => { const g = game([{...mid}]); g.sides[0].gear = [piece]; g.phase = "action";
                        return (runOps(g, [["discardRandom", 1]], "probe").promptQ || []).length; };
  assert.equal(at(card("Beaten Trackers")), 1, "7 effective clears the printed 6");
  assert.equal(at(eight), 0, "…and misses the printed 8");
});

/* CLASH compares the power of the top card of each deck, and the deck is a
   zone other than the combat chain — so clause 2 reaches it, and each card
   must be read with ITS OWN owner's build. Seven of Kayo's cards clash. */
test("clash reads effective power, each side with its own build — DRIVEN", {skip}, () => {
  /* IT USED TO GREP THE TRAINER'S CLASH LOOP, and that loop moved into
     `effects.resolveClash` at v3.94 — a source slice rots where a rule
     moves (v3.22, v3.28), and it could never have said anything about the
     table, where the whole mechanic did not exist.

     THE FIXTURE IS BUILT SO THE TWO BUILDS DECIDE THE OUTCOME. Kayo's
     clause 2 gives +1{p} in any zone but the chain, and the top of a deck
     is such a zone. Mine prints 5 (6 to Kayo); theirs prints 6 (6 to
     them, who have no such passive). Read correctly that is a TIE and no
     token is created; read with ONE build applied to both cards it is
     6 vs 7 and the opponent wins one. */
  const top = (nm, power) => ({name: nm, uid: nm, pitch: 1, cost: 0, power,
    tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []});
  const clashCard = Object.assign(card("Clash of Might"), {uid: "cm1"});

  const run = (mine, theirs) => {
    const g = game([], {builds: [kayoBuild(), {}]});
    const sides = g.sides.slice();
    sides[0] = {...sides[0], deck: [top("mine", mine)], blockH: [clashCard.uid],
                hand: [clashCard]};
    sides[1] = {...sides[1], deck: [top("theirs", theirs)]};
    const g2 = {...g, sides};
    const out = H.fx(g2, (fx, n) => fx.resolveClash(n, 0, [clashCard]));
    return {me: (out.sides[0].board || []).length, foe: (out.sides[1].board || []).length};
  };

  /* 5 (Kayo: 6) vs 6 (theirs: 6) — a TIE, and a tie is no winner
     (CONFIRMED, user 2026-08-19). */
  assert.deepEqual(run(5, 6), {me: 0, foe: 0},
    "each card read with its OWN owner's build makes this a tie");
  /* and the two directions, so the drill cannot pass by creating nothing */
  assert.deepEqual(run(6, 6), {me: 1, foe: 0}, "6 (Kayo: 7) beats a printed 6");
  assert.deepEqual(run(4, 6), {me: 0, foe: 1}, "4 (Kayo: 5) loses to a printed 6");
});

/* ---- A KEYWORD THE CARD ONLY GRANTS CONDITIONALLY --------------------- */

test("Pulping's dominate is GATED, and Smash Instinct's intimidate is not", {skip}, () => {
  const pulping = card("Pulping"), smash = card("Smash Instinct");
  assert.equal(P.hasKw(pulping, "dominate"), true, "it is on the card somewhere");
  assert.equal(P.kwGated(pulping, "dominate"), true,
    'but only inside "IF a card with 6 or more {p} is discarded this way"');
  assert.equal(P.hasKwNow(pulping, "dominate"), false,
    "so the engine must not hand it over unconditionally — that is v2.31's lesson, " +
    "applied to fx.ga in 2.31 and never to hasKw");

  /* A TRIGGER IS NOT A GATE. "When this attacks, intimidate" fires on every
     swing; treating it as conditional would turn the card off instead. */
  assert.equal(P.kwGated(smash, "intimidate"), false);
  assert.equal(P.hasKwNow(smash, "intimidate"), true);
});

test("the gate can still fire — the clause grants the keyword", {skip}, () => {
  const cl = P.classifyClause("If a card with 6 or more {p} is discarded this way, this gets dominate");
  assert.equal(cl.cond, "discard6way");
  assert.deepEqual(cl.ops, [["gainKw", "dominate"]],
    "refusing the unconditional grant without building the conditional one would " +
    "just turn the card off, which is the opposite error");
});

test("the trainer asks whether dominate is ACTIVE, not whether it is mentioned", {skip}, () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.match(html, /const dominating = hasKwNow\(card,"dominate"\) \|\| \(n\._kwGrant\|\|\[\]\)/,
    "dummyDefence must read hasKwNow plus this resolution's granted keywords");
  assert.ok(!/hasKw\(card,"dominate"\)/.test(html),
    "the bare hasKw reading is what held the defender to one card on every Pulping swing");
});

/* ---- A BLOCK HAS NO PLAY ---------------------------------------------- */

test("Test of Might cannot be played as an action", {skip}, () => {
  const tom = card("Test of Might");
  const T = require("../engine/types.js");
  assert.equal(T.isBlock(tom), true, "Test of Might is a Block");
  assert.equal(T.isPlayable(tom), false, "and a Block has no play at all");
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.match(html, /DawnTypes\.isBlock\(card\)/,
    "tryPlay must refuse a Block — otherwise it is a free 0-cost play that spends " +
    "an action point and does nothing. judge.js has refused it since v2.47; the " +
    "trainer never did, and Kayo runs two copies.");
});

/* ---- A CARD IN HAND WITH AN ACTIVATED ABILITY -------------------------- */

test("Agile Windup and Rally the Coast Guard both read their ability", {skip}, () => {
  const aw = P.fxParse(card("Agile Windup")).handAbility;
  assert.ok(aw, "Instant - Discard this: Create an Agility token");
  assert.equal(aw.cost, "self", "it spends ITSELF");
  assert.deepEqual(aw.ops, [["token", "agility", 1, "self"]]);

  const rc = P.fxParse(card("Rally the Coast Guard")).handAbility;
  assert.ok(rc, "Once per Turn Instant - Discard a card: This gets +3{d}");
  assert.equal(rc.cost, "card", "it spends ANOTHER card — a different cost, and a choice");
  assert.equal(rc.oncePerTurn, true);
  assert.deepEqual(rc.ops, [["defBuff", 3]]);
  assert.equal(P.fxParse(card("Rally the Coast Guard")).activateIf.kind, "defending",
    "and it may only be activated while it is defending");
});

/* FOUND BY PLAYING THE MIRROR (v2.64), AND THE MAP IS GONE (v4.53).
   Rally's +3{d} was written to `s.defBonus` and thrown away one line
   before the wall was totalled: `takeIt`'s no-pause path called
   `finishBlock(s, {})`. A 2+3 defender locked the defence at 3, and the
   whole suite was green — the bonus map had only ever been produced and
   consumed inside a single defpay cycle, so nothing checked the other
   path.

   THE CARRY WAS THE FIX AND THE MAP WAS THE DEFECT. `defBonus` was a
   SECOND record of what `applyDefMod` has held since v3.89 and
   `defendValue` reads on both boards, and a second record is dropped by
   whoever forgets to carry it — which is what happened. Held on the SIDE
   there is nothing to carry and nothing to drop, so this drill pins the
   PROPERTY by driving the one reader, and the trainer's half is that no
   second map survives to be forgotten again. */
test("a defence bonus raised before the block reaches the wall", {skip}, () => {
  const rally = {...C.resolveEntry(DB(), {name: "Rally the Coast Guard", p: 3, code: null, q: 1}), uid: "rl1"};
  let g = H.state({name: "You", res: 9, ap: 3, hand: [rally, {uid: "sp", name: "Spare", pitch: 1}],
                   deck: [{uid: "d1", name: "F"}], blockH: ["rl1"]},
                  {name: "Them", deck: [{uid: "d2", name: "F2"}]},
                  {actor: 0, turnPlayer: 0, seed: "rally"});
  const printed = E.defendValue(g.sides[0], rally, {});
  const r = H.fx(g, (f, st) => f.activateHandAbility(st, rally).game);
  assert.equal(E.defendValue(r.sides[0], rally, {}) - printed, 3,
    "the brace reaches the one reader both walls use — no caller has to carry it");
  /* AND IT IS STILL THERE AFTER A REBUILD, which is the half `defBonus`
     could not promise: a per-cycle game key is dropped by any code path
     that rebuilds the state without naming it. */
  const rebuilt = {...r, mode: "block"};
  assert.equal(E.defendValue(rebuilt.sides[0], rally, {}) - printed, 3,
    "held on the SIDE, so a state rebuild that names no bonus map cannot lose it");

  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const code = html.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/\bdefBonus\b/.test(code),
    "and no second per-defender map survives in the trainer to be forgotten again");
  assert.ok(/const finishBlock = \(s\) => \{/.test(code),
    "so the wall is told nothing — `defendValue` counts the `defMod` itself");
});

test("the hand-ability route is wired, and nothing is named", {skip}, () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.match(html, /const handPow = c =>/, "the synthetic ability card");
  assert.match(html, /const handAbilityOK = \(s, c\) =>/, "and the question of whether it is live now");
  assert.match(html, /const activateHand = c => setG/, "and the reducer");
  assert.match(html, /y\.hand\.forEach\(c => \{ const hp = handPow\(c\)/,
    "peekables must span it, or the preview fails silently while the tap still arms");
  assert.match(html, /hand\.flatMap\(handCell\)/,
    "the ability is its own cell — one tap target cannot mean two things");
  /* THE DEFENCE BUFF STILL MUST NOT GO THROUGH `runOps` — that case only
     LOGS (v4.53's `defBuffOf` header) — and as of v4.53 the trainer does
     not route it either: `activateHandAbility` lands it on the card. */
  assert.ok(!/r\.dbuff/.test(html),
    "the shared body lands the +{d}; a caller that routes one is a second record of it");
  for(const nm of ["Agile Windup", "Rally the Coast Guard"])
    assert.ok(!new RegExp('"' + nm + '"').test(html), `${nm} must not be special-cased by name`);
});

test("the ability reader claims exactly the cards that print one", {skip}, () => {
  /* Five pool cards, found by reading text — three of them nothing to do
     with Kayo, which is the golden rule working rather than a coincidence. */
  const hits = [];
  for(const h of W.HEROES){
    const d = GM.parseDeck(W.DECKS[h.k]), sa = (h.code || "").slice(0, 3);
    for(const e of [...d.gear, ...d.deck]){
      const c = C.resolveEntry(DB(), e, sa);
      if(c.resolved && P.fxParse(c).handAbility) hits.push(c.name + "|" + c.pitch);
    }
  }
  assert.deepEqual([...new Set(hits)].sort(),
    /* + Runic Disposition|1 AT v6.46 (Viserai, Between Worlds opened). */
    /* + Herald of Victoria|2 AT v6.47 ("Instant - Discard this: ...", Prism) */
    ["Agile Windup|3", "Arcane Twining|3", "Herald of Victoria|2", "Photon Splicing|3",
     "Rally the Coast Guard|3", "Reaper's Call|3", "Runic Disposition|1"]);
});

/* ---- STRONGEST SURVIVE: the defender's escape hatch -------------------- */

test("Strongest Survive reads its 'unless they reveal' half", {skip}, () => {
  for(const p of [1, 2, 3]){
    const c = C.resolveEntry(DB(), {name: "Strongest Survive", p, code: null, q: 1}, "SKA");
    const fx = P.fxParse(c);
    /* `onHitHero` at v3.45 — Strongest Survive prints "when this hits a
       HERO", so an ally hit makes nobody discard. The clause is read the
       same way; only which list it lands in changed. */
    assert.deepEqual(fx.onHitHero, [["foeDiscardUnlessReveal", 1]],
      `pitch ${p}: classifyClause returned BYTE-IDENTICAL output with and without the ` +
      `"unless they reveal…" clause, so all six copies discarded unconditionally — ` +
      `stronger than printed`);
  }
  /* the plain wording must be untouched — other heroes rely on it */
  assert.deepEqual(P.classifyClause("they discard a card").ops, [["foeDiscard", 1]]);
});

test("the reveal beats the DAMAGE DEALT, not the printed power", {skip}, () => {
  const b = kayoBuild();
  const mk = (nm, pow) => ({name: nm, uid: nm, pitch: 1, power: pow, cost: 0,
    tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []});

  /* a 7-power swing stopped to 3 is beaten by a 4 */
  const g = game([]);
  g.sides[1].hand = [mk("spare", 4)];
  g.lastDmg = 3;
  const dodged = runOps(g, [["foeDiscardUnlessReveal", 1]], "Strongest Survive");
  assert.equal(dodged.sides[1].hand.length, 1, "they revealed and kept the card");
  assert.equal(dodged.sides[1].grave.length, 0, "nothing was discarded");

  /* and when nothing in hand beats it, the discard lands */
  const g2 = game([]);
  g2.sides[1].hand = [mk("small", 2)];
  g2.lastDmg = 5;
  const hit = runOps(g2, [["foeDiscardUnlessReveal", 1]], "Strongest Survive");
  assert.equal(hit.sides[1].hand.length, 0, "nothing beat 5, so a card goes");
  assert.equal(hit.sides[1].grave.length, 1);
  assert.equal(hit.sides[1].grave[0]._disc, true, "and it is stamped as a discard");
});

test("the revealed card is read with the DEFENDER's own build", {skip}, () => {
  /* THE TWO SEATS HOLD DIFFERENT BUILDS, and until v2.80 no drill in this
     file could say so: the context handed one build to both `bAct` and
     `bFoe`, so this drill passed on an engine that read the ATTACKER's
     build for the defender's hand and had to assert on the source instead.
     Judge's own context reads `g.builds[seat]`, so the two can differ —
     and here they deliberately do.

     Seat 1 is the Kayo. Seat 0 is NOT, so an engine reaching for the
     attacker's build finds no clause 2 at all and the escape fails. */
  const g = game([], {builds: [{}, kayoBuild()]});
  g.sides[1].hand = [card("Unexpected Backhand")];   // printed 5 -> 6 for a Kayo
  g.lastDmg = 5;
  const out = runOps(g, [["foeDiscardUnlessReveal", 1]], "Strongest Survive");
  assert.equal(out.sides[1].hand.length, 1,
    "printed 5 is not greater than 5, but THEIR clause 2 makes it a 6 — they escape, " +
    "and the attacker has no clause 2 to lend them");
  assert.equal(out.sides[1].grave.length, 0);

  /* THE CONTROL, or the drill passes just as well on an engine that never
     discards at all: the same card, the same damage, and no clause 2 on
     either seat — now nothing beats 5 and the card goes. */
  const bare = game([], {builds: [{}, {}]});
  bare.sides[1].hand = [card("Unexpected Backhand")];
  bare.lastDmg = 5;
  const hit = runOps(bare, [["foeDiscardUnlessReveal", 1]], "Strongest Survive");
  assert.equal(hit.sides[1].hand.length, 0, "without their hero the printed 5 does not beat 5");
  assert.equal(hit.sides[1].grave.length, 1);

  const efx = fs.readFileSync(path.join(__dirname, "..", "engine", "effects.js"), "utf8");
  assert.match(efx, /zonePow\(c, bFoe\(n\)\) > dmg/,
    "the defender's hand must be read with bFoe, never bAct");
});

/* ---- SAVAGE FEAST: a cost that was never paid ------------------------- */

test("Savage Feast's additional cost is read, and it is RANDOM", {skip}, () => {
  const fx = P.fxParse(card("Savage Feast"));
  assert.ok(fx.addCost, "the card NAMES ITSELF rather than saying 'this', and there is no comma after the name");
  assert.equal(fx.addCost.discard, 1);
  assert.equal(fx.addCost.random, true,
    "printed 'a random card' — the engine's auto-discard picks your lowest-value card, " +
    "which is strictly better than printed");
  assert.ok((fx.conds || []).some(c => c.cond === "discard6way"),
    '"discarded as an additional cost to play it" is the same scoping as "this way" — ' +
    "the discard this card just made, not the turn's history");
});

test("the additional-cost discard is stamped and counts as this way", {skip}, () => {
  const efx = fs.readFileSync(path.join(__dirname, "..", "engine", "effects.js"), "utf8");
  assert.ok(!/actMut\(n\)\.grave = \[\.\.\.gy\(n\.turn, \.\.\._toGrave\)/.test(efx),
    "the additional-cost discard must use gyDisc — with plain gy it is indistinguishable " +
    "from a card that was merely played, and no discard check can see it");
  assert.match(efx, /actMut\(n\)\.grave = \[\.\.\.gyDisc\(n\.turn, \.\.\._toGrave\)/);
  assert.match(efx, /n\._discWay = \[\.\.\.\(n\._discWay\|\|\[\]\), \.\.\.pool\.map/,
    "and record it, or the card's own rider cannot see the card it just fed the cost");
});

/* ---- PREDATORY PLATING ------------------------------------------------ */

/* DRIVEN, NOT GREPPED (v3.04). This read `index.html` for the gate's
   source, and the gate moved to `engine/effects.js` when it was shared
   with judge.js — a source guard aimed at the wrong file passes by
   finding nothing, so it is asked of the function instead. */
test('"control a card with 6 or more {p}" includes the live attack', {skip}, () => {
  const gate = {kind: "controlPow", n: 6};
  const bare = H.state({name: "Kayo", board: [], gear: []}, {name: "Them"}, {actor: 0});
  assert.equal(E.activateIfOk(bare, gate), false,
    "nothing over 6 anywhere — without this the drill passes on a gate that always says yes");

  /* RULING (user, 2026-08-08): arena + equipment + the attack currently on
     the COMBAT CHAIN. Board and gear alone left Kayo with nothing over 3
     power, so Predatory Plating was unactivatable in his own deck. */
  const big = {...card("Buckwild"), uid: "big"};
  assert.ok((big.power || 0) >= 6, "the fixture card must actually print 6+");
  assert.equal(E.activateIfOk({...bare, pend: {card: big}}, gate), true,
    "the live attack on the chain counts");
  assert.equal(E.activateIfOk({...bare, sides: [{...bare.sides[0], gear: [big]}, bare.sides[1]]}, gate), true,
    "and so does equipment");
});

/* ---- THE BUG THIS WHOLE DISTINCTION EXISTS FOR ------------------------ */

test("a PLAYED attack in the graveyard does not count as a discard", {skip}, () => {
  /* An attack card is put into the graveyard at declaration. Counting the
     graveyard therefore let any 6-power attack already played satisfy
     "you've discarded a card with 6 or more {p} this turn" — and a
     6-power attack satisfied it for itself. */
  const b = kayoBuild();
  const played = {...card("Buckwild"), _gy: 2};        // reached the graveyard by being PLAYED
  const discarded = {...card("Bear Hug"), _gy: 2, _disc: true};
  const had6 = grave => grave.some(c => c._gy === 2 && c._disc && P.pow6(c, b));
  assert.equal(had6([played]), false, "played, not discarded — it must not count");
  assert.equal(had6([discarded]), true, "an actual discard does");
});
