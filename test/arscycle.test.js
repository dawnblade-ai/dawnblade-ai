/* ============================================================
   AZALEA'S ARSENAL CYCLE (v3.71)

   "Once per Turn Action - 0: Put a card from your arsenal on the bottom
    of your deck. If you do, put the top card of your deck face-up into
    your arsenal. If it's an arrow, it gets dominate until end of turn.
    Go again"

   READ THE HERO ABILITY BEFORE THE CARDS (v2.55, Kayo). Her deck was 28
   of 32 `full` and her hero did NOTHING AT ALL: `parseHeroPower` refused
   the line, so `build.js` built her no powCard and neither board could
   offer it. What that ability is, is the ENGINE of the deck — Swift Shot,
   Dry Powder Shot and Entangling Shot each print "when this is put
   face-up into your arsenal", and Crow's Nest watches for an arrow put
   face-up FROM YOUR DECK, which nothing in the pool could do.

   THE THREE SENTENCES ARE ONE MECHANISM, and two of them reach across the
   clause split: "if you DO" names the first sentence's put, "IT" names the
   card the second one moved. So the reader is a WHOLE-CARD one in
   `fxParse` — the place `optCost` pairs its halves and Sharpen folds its
   wipe — and the op is one op rather than three.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");

const P = require("../engine/parser.js");
const B = require("../engine/build.js");
const G = require("../engine/game.js");
const RNG = require("../engine/rng.js");
const H = require("./helpers/judged.js");
const J = require("../engine/judge.js");
const {loadData} = require("./helpers/extract.js");

const skip = !H.hasDb() && "no cached card database";

const AZ = "Once per Turn Action - 0: Put a card from your arsenal on the bottom of "
         + "your deck. If you do, put the top card of your deck face-up into your "
         + "arsenal. If it's an arrow, it gets dominate until end of turn. Go again";

/* Her real build, so the drills measure the powCard a player is handed
   rather than one the drill wrote. */
let _b = null;
function build(){
  if(_b) return _b;
  const W = loadData();
  const h = W.HEROES.find(x => x.k === "azalea");
  _b = B.buildSide(h, G.parseDeck(W.DECKS.azalea), H.db(), {}, RNG.make("arscycle"), {n: 0}).b;
  return _b;
}

/* ---- 1. THE ROUTE ---------------------------------------------------- */

test("parseHeroPower answers Azalea's line — without it she has no powCard", () => {
  /* The refusal was CORRECT until the payload had a reader (v3.47): a
     powCard whose effect nothing can run is a tap that does nothing. What
     changed is the reader, so the route follows. */
  const hp = P.parseHeroPower(AZ);
  assert.ok(hp, "parseHeroPower must answer, or build.js builds no HPOW at all");
  assert.equal(hp.kind, "action");
  assert.equal(hp.cost, 0);
});

test("…and it is still narrow: an unrelated conditional ability is refused", () => {
  /* v2.34's rule. The guard accepts exactly two named shapes — the arsenal
     PUT and now the arsenal CYCLE — because a broad relaxation would raise
     the tier of cards nothing wires. A drill that only proves the new shape
     passes would pass just as well against a guard deleted outright. */
  assert.equal(P.parseHeroPower(
    "Action - {r}: If you control an aura, draw two cards and gain 3 life"), null);
  /* THE SECOND HALF USED AN UNREADABLE PAYLOAD AS ITS NEAR-MISS, AND v4.82
     GAVE IT A READER. "Put a card from your HAND on the bottom of your
     deck" is Rising Sun, Setting Moon's put-back, so the line now reads —
     v3.47's shape, reading the payload creates the route. What the drill
     was protecting is that the cycle anchor, which reads "…from your
     ARSENAL on the bottom…", does not claim a HAND put-back; so that is
     what it asks now, and the refusal half moves to a payload genuinely
     unread. */
  assert.equal(P.parseHeroPower(
    "Action - 0: Put a card from your arsenal into your soul"), null);
  const hand = P.parseHeroPower("Action - 0: Put a card from your hand on the bottom of your deck");
  assert.ok(hand && hand.kind === "action", "the hand put-back reads as an ordinary ability now");
  const ops = P.classifyClause("put a card from your hand on the bottom of your deck").ops;
  assert.equal(ops[0][0], "pickPrompt", "…a pick");
  assert.equal(ops[0][1].zone, "hand", "…out of the HAND — not the arsenal cycle");
  assert.equal(ops.some(o => o[0] === "arsCycle"), false);
});

test("the anchor cannot claim Iyslander's arsenal line", {skip}, () => {
  /* Two pool records print "from your arsenal" and the other one is
     Iyslander's "you may play blue non-attack action cards FROM YOUR
     ARSENAL as though they were instants". An unanchored pattern would
     claim it — so the whole sentence is matched, not a phrase inside it. */
  const iy = P.fxParse(Object.assign({}, H.card("Frost Spike", 1),
    {name: "IYS-PROBE", tx: "If it's not your turn, you may play blue non-attack "
      + "action cards from your arsenal as though they were instants."}));
  assert.equal(iy.ops.filter(o => o[0] === "arsCycle").length, 0);
});

/* ---- 2. WHAT THE POWCARD PARSES TO ---------------------------------- */

test("the built powCard reads FULL, with the cycle and its grant", {skip}, () => {
  const b = build();
  assert.ok(b.HPOW, "Azalea must have a hero powCard");
  const fx = P.fxParse(b.HPOW);
  assert.equal(fx.tier, "full");
  assert.ok(fx.ga, "the printed Go again rides on the powCard's own text");
  const cyc = fx.ops.filter(o => o[0] === "arsCycle");
  assert.equal(cyc.length, 1, "one op for three sentences");
  /* BOTH HALVES COME OFF THE PRINTED LINE. A hardcoded "arrow"/"dominate"
     is right for this card and silently wrong for the next one — the same
     rule `rustDestroy` and Thunder Quake's heave follow for their
     numbers, and Sharpen for its threshold.

     THE SHAPE IS SHARED WITH BRAVO'S (v3.72). Azalea's grant tests a TYPE
     and stamps a keyword; his tests a KEYWORD and stamps power AND a
     keyword. One reader, one spec — the second copy is where the drift
     starts. */
  assert.deepEqual(cyc[0][1], {ifTt: "arrow", ifKw: null, pow: 0, kw: ["dominate"]});
});

test("BOTH HALVES ARE READ, not assumed — a synthetic line proves it", () => {
  /* No pool card prints another subject or another keyword, so a fixture
     taken from the pool alone cannot tell a READ value from a literal.
     `dominate` is the only keyword the vocabulary admits (below), so the
     half this can move is the SUBJECT. */
  const fx = P.fxParse({name: "CYC-SUBJ", pitch: 0, tt: "Hero Ability", kw: [],
    tx: "Put a card from your arsenal on the bottom of your deck. If you do, put "
      + "the top card of your deck face-up into your arsenal. If it's a dagger, it "
      + "gets dominate until end of turn."});
  assert.deepEqual(fx.ops.filter(o => o[0] === "arsCycle")[0][1],
    {ifTt: "dagger", ifKw: null, pow: 0, kw: ["dominate"]});
});

test("HALF THE CARD IS NOT THE CARD: sentence 1 alone refuses", () => {
  /* v2.29. Read on its own, "put a card from your arsenal on the bottom of
     your deck" is a DRAWBACK with its payoff dropped — strictly worse than
     printed, and filed as though the card worked. */
  const fx = P.fxParse({name: "CYC-HALF", pitch: 0, tt: "Hero Ability", kw: [],
    tx: "Put a card from your arsenal on the bottom of your deck."});
  assert.equal(fx.ops.filter(o => o[0] === "arsCycle").length, 0);
  assert.equal(fx.tier, "none");
});

test("THE KEYWORD VOCABULARY IS CLOSED — an unknown grant is dropped", () => {
  /* v3.55's rule about counter kinds, one mechanic over: a keyword nothing
     consumes is a no-op wearing a name, and `parser.defCap` is the only
     reader an arsenal keyword stamp currently has. The CYCLE still reads —
     it is the mechanism and stands on its own — so the card is weaker than
     printed in exactly one clause rather than inert. */
  const fx = P.fxParse({name: "CYC-KW", pitch: 0, tt: "Hero Ability", kw: [],
    tx: "Put a card from your arsenal on the bottom of your deck. If you do, put "
      + "the top card of your deck face-up into your arsenal. If it's an arrow, it "
      + "gets overpower until end of turn."});
  const cyc = fx.ops.filter(o => o[0] === "arsCycle");
  assert.equal(cyc.length, 1, "the cycle still reads");
  assert.equal(cyc[0][1], null, "…and the unbuilt keyword is not carried");
  /* and the clause is left UNREAD, so the audit still reports the gap */
  assert.ok(fx.clauses.some(c => c.st === "skip" && /overpower/.test(c.t)));
});

/* ---- 3. DRIVEN: what actually happens ------------------------------- */

function board(arsName, topName, o){
  const b = build();
  const opt = o || {};
  const ars = arsName == null ? null
    : Object.assign({}, H.card(arsName, 1), {uid: 900});
  const deck = [Object.assign({}, H.card(topName, 1), {uid: 901}),
                Object.assign({}, H.card("Nimblism", 1), {uid: 902})];
  return H.state({arsenal: ars, deck: opt.emptyDeck ? [] : deck, res: 9, ap: 1, hand: []},
                 {}, {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
}
const fire = g => H.execute(g, build().HPOW, "hero", -1, {});

test("DRIVEN: the cycle moves BOTH cards, and in the printed direction", {skip}, () => {
  const n = fire(board("Take Aim", "Swift Shot"));
  /* The two cards are DIFFERENT records on purpose: a fixture where the
     arsenal card and the deck top coincide cannot tell a cycle from a
     no-op (v3.26). */
  assert.equal(n.sides[0].arsenal.uid, 901, "the deck top is now the arsenal");
  assert.equal(n.sides[0].deck[n.sides[0].deck.length - 1].uid, 900,
    "…and the old arsenal card is on the BOTTOM, not the top");
  assert.equal(n.sides[0].deck.length, 2);
});

test("DRIVEN: it goes up FACE UP, and the arrow's own trigger fires", {skip}, () => {
  /* THE SHARED BODY (v3.17: the event is one body or it is not an event).
     Swift Shot prints "when this is put face-up into your arsenal, it gets
     go again this turn" — if this route had its own copy of the walk, the
     stamp would be the thing that quietly went missing. */
  const n = fire(board("Take Aim", "Swift Shot"));
  assert.equal(n.sides[0].arsenal._faceUp, true);
  assert.equal(n.sides[0].arsenal._upTurn, 3);
  assert.equal(n.sides[0].arsenal._arsGA, true);
  /* the OTHER trigger shape, so the drill is not pinned to one op kind */
  const m = fire(board("Take Aim", "Dry Powder Shot"));
  assert.equal(m.sides[0].arsenal._arsPow, 2);
});

test("DRIVEN: an EMPTY arsenal does nothing at all", {skip}, () => {
  /* "IF YOU DO" IS LOAD-BEARING. Nothing is put on the bottom, so nothing
     comes off the deck. Reading the second sentence unconditionally makes
     her hero strictly stronger than printed on the one board state where
     the cost cannot be paid — a free face-up card off an empty arsenal. */
  const g = board(null, "Swift Shot");
  const n = fire(g);
  assert.equal(n.sides[0].arsenal, null, "nothing arrives");
  assert.deepEqual(n.sides[0].deck.map(c => c.uid), [901, 902], "and the deck is untouched");
});

test("DRIVEN: with an EMPTY deck the same card comes straight back, face up", {skip}, () => {
  /* THE LITERAL READING IS THE RIGHT ONE, and this drill was written
     expecting the opposite. The card goes to the bottom of a deck that is
     empty, so the deck now holds exactly it — and "the top card of your
     deck" is that same card. It comes back FACE UP, which is a real line
     of play and not a bug.

     Check your own fixture before believing a new instrument (v3.70): the
     engine was right and the expectation was invented. */
  const n = fire(board("Take Aim", "Swift Shot", {emptyDeck: true}));
  assert.equal(n.sides[0].arsenal.uid, 900, "the same card, back where it started");
  assert.equal(n.sides[0].arsenal._faceUp, true, "…but now face UP, which is the point");
  assert.deepEqual(n.sides[0].deck, [], "and the deck is empty again");
});

test("DRIVEN: the dominate grant reads the SUBJECT — a non-arrow gets none", {skip}, () => {
  /* BOTH HALVES OR THE DRILL PROVES NOTHING (v3.45). A grant that fires on
     nothing passes the negative half perfectly, so the same board is driven
     twice with only the deck top changed. */
  const arrow = fire(board("Take Aim", "Swift Shot"));
  const other = fire(board("Take Aim", "Nimblism"));
  assert.deepEqual(arrow.sides[0].arsenal._arsKw, ["dominate"]);
  assert.equal(other.sides[0].arsenal._arsKw, undefined);
  assert.equal(other.sides[0].arsenal._faceUp, true,
    "…and the non-arrow still goes up: only the GRANT is conditional");
});

/* ---- 4. THE GRANT IS SPENT WHERE IT MATTERS ------------------------- */

function playArrow(stamped, turn){
  const arrow = Object.assign({}, H.card("Swift Shot", 1),
    {uid: 800, _faceUp: true, _upTurn: 3}, stamped ? {_arsKw: ["dominate"]} : {});
  const g = H.state({arsenal: arrow, deck: [Object.assign({}, H.card("Nimblism", 1), {uid: 801})],
                     res: 9, ap: 1, hand: []}, {},
                    {actor: 0, turnPlayer: 0, turn: turn, builds: [build(), {}]});
  return H.execute(g, arrow, "arsenal", -1, {});
}

test("DRIVEN: the stamped arrow reaches the wall holding dominate", {skip}, () => {
  /* GO ALL THE WAY TO THE OBSERVABLE. `_arsKw` on the card is a stamp
     nobody reads; `pend.defCap` is what BOTH walls are built from. */
  assert.deepEqual(playArrow(true, 3).pend.defCap, {n: 1, count: "hand"});
  assert.equal(playArrow(false, 3).pend.defCap, null,
    "the control — without the stamp the same card caps nothing");
});

test("DRIVEN: …and it expires with the turn, like every other arsenal stamp", {skip}, () => {
  /* "UNTIL END OF TURN". `_upTurn` is the whole mechanism, shared with
     `_arsPow` and `_arsGA`: an arrow held over keeps the card and loses
     the keyword. */
  assert.equal(playArrow(true, 4).pend.defCap, null);
});

test("DRIVEN: the wall actually refuses the second defender", {skip}, () => {
  /* The cap is only real if `judge.legal` enforces it. */
  const n = playArrow(true, 3);
  const blk = uid => ({uid, name: "Blocker " + uid, tt: "Guardian Action",
                       pitch: 1, cost: 1, power: 2, def: 3, tx: "", kw: []});
  const g = Object.assign({}, n, {phase: "action", step: "defend", priority: 0,
    passed: [], attacker: 0, stack: [],
    pend: Object.assign({}, n.pend, {target: {kind: "hero"}})});
  g.sides = g.sides.slice();
  g.sides[1] = Object.assign({}, g.sides[1], {hand: [blk(61), blk(62)], gear: []});
  const first = J.reduce(g, {t: "defend", uid: 61}, 1).state;
  assert.equal(J.legal(g, {t: "defend", uid: 61}, 1), null, "one is legal");
  assert.ok(/more than 1/.test(String(J.legal(first, {t: "defend", uid: 62}, 1))),
    "a second must be refused");
});

/* ---- 5. THE ONE-BOARD GAP THIS FOUND -------------------------------- */

test("DRIVEN: a GRANTED dominate rides on the link, not on the resolution", {skip}, () => {
  /* v3.01's shape, found while building the stamp. `parser.defCap` merges
     a held grant with the card's PRINTED dominate and both walls call it —
     but `_kwGrant` is resolution-scoped and `judge.js` calls `defCap` with
     no `kwGrant` at all, so a dominate the card was GRANTED reached the
     trainer's wall and never the table's.

     Pulping is the pool's only such card: "if a card with 6 or more {p} is
     discarded this way, this gets dominate". Folding the merge in at
     DECLARATION is the fix, and it is idempotent for a card that prints
     the keyword — the wall re-reads the same card and takes the tightest
     of two identical caps. */
  const big = uid => ({uid, name: "Heavy " + uid, tt: "Brute Action - Attack",
                       ty: ["Brute", "Action", "Attack"], tx: "", kw: [],
                       power: 6, pitch: 1, cost: 0, def: 2});
  const g = H.state({hand: [big(701), big(702)], deck: [big(703)], res: 9, ap: 1},
                    {}, {actor: 0, turnPlayer: 0, turn: 3});
  const n = H.execute(g, Object.assign({}, H.card("Pulping", 1), {uid: 700}), "hand", -1, {});
  assert.deepEqual(n._kwGrant, ["dominate"], "the gate fired");
  assert.deepEqual(n.pend.defCap, {n: 1, count: "hand"},
    "…so the restriction must be on the link, where the table's wall reads it");
});

/* ============================================================
   THE REST OF HER PACKAGE (v3.72) — what the cycle unlocked.

   Two cards that had no route at all until something could put a card
   face-up into the arsenal FROM THE DECK, which is a thing no card in the
   pool could do until v3.71.
   ============================================================ */

/* ---- SPIRE SNIPING: a reorder is not an opt -------------------------- */

test("Spire Sniping reads to `lookOrder`, which is NOT `opt`", {skip}, () => {
  /* Opt lets you send cards to the BOTTOM; this only reorders the top. So
     reading it as `opt` is wrong in both directions at once — stronger,
     because a card could be buried, and it would fire Blaze's "whenever
     you OPT" energy trigger off a card that does not opt.

     A recorded refusal, discharged: `test/parser.test.js` carried the
     reason in its own assertion text for two versions (v3.38's rule). */
  H.db();
  const fx = P.fxParse(H.card("Spire Sniping", 2));
  assert.equal(fx.tier, "full");
  assert.deepEqual(fx.arsenalUp, [["lookOrder", 2]]);
  assert.equal((fx.ops || []).filter(o => o[0] === "opt").length, 0,
    "it must not read as an opt — Blaze's energy trigger watches that word");
});

test("DRIVEN: the reorder moves the top two and buries nothing", {skip}, () => {
  /* THE WHOLE POINT IS WHAT DOES *NOT* HAPPEN. A drill that only checks
     the new top card passes just as well against an `opt`, which would
     have sent the toggled card to the bottom of the deck. */
  H.db();
  const held = Object.assign({}, H.card("Take Aim", 1), {uid: 900});
  const deck = [Object.assign({}, H.card("Spire Sniping", 2), {uid: 901}),
                Object.assign({}, H.card("Nimblism", 1), {uid: 902}),
                Object.assign({}, H.card("Swift Shot", 1), {uid: 903}),
                Object.assign({}, H.card("Widowmaker", 2), {uid: 904})];
  const g = H.state({arsenal: held, deck, res: 9, ap: 1, hand: []}, {},
                    {actor: 0, turnPlayer: 0, turn: 3, builds: [build(), {}]});
  const n = H.execute(g, build().HPOW, "hero", -1, {});
  assert.equal(n.sides[0].arsenal.uid, 901, "Spire Sniping went face up");
  assert.ok(n.prompt, "…so its trigger opened the reorder sheet");
  assert.equal(n.prompt.keepTop, true);
  assert.deepEqual(n.prompt.cards.map(c => c.uid), [902, 903]);
  const sel = J.reduce(n, {t: "promptSel", i: 0}, 0).state;
  const out = J.reduce(sel, {t: "promptConfirm"}, 0).state;
  assert.deepEqual(out.sides[0].deck.map(c => c.uid), [903, 902, 904, 900],
    "the toggled card goes UNDER the other one and stays in the top two");
});

test("a one-card look has no order to choose, so no sheet opens", {skip}, () => {
  /* v3.55: a sheet offering a single forced choice is a tap that teaches
     nothing — and unlike an opt there is no "or the bottom" alternative to
     make it a decision. */
  H.db();
  const g = H.state({deck: [Object.assign({}, H.card("Nimblism", 1), {uid: 910})],
                     res: 9, ap: 1}, {}, {actor: 0, turn: 3});
  const n = J.openPrompt(H.runOps(g, [["lookOrder", 2]], "probe"));
  assert.equal(n.prompt || null, null, "no sheet — `prompt` is absent, not null");
  assert.deepEqual(n.sides[0].deck.map(c => c.uid), [910], "…and the deck is untouched");
});

/* ---- CROW'S NEST: the specialization, and the counters it feeds ------ */

test("Crow's Nest reads FULL, and its counter lands in the ARSENAL", {skip}, () => {
  /* "IT" IS THE ARROW THAT WAS PUT, not the Quiver watching it. Read off
     the piece alone, `["aim",1]` lands on whatever is on the chain — a
     different card, on a different turn. v3.66's sharpened sword and
     v2.33's Bull's Eye Bracers, third and fourth outings. */
  H.db();
  const fx = P.fxParse(H.card("Crow's Nest", 0));
  assert.equal(fx.tier, "full");
  assert.deepEqual(fx.arsUpDeck, {tt: "arrow", pay: 1, ops: [["aim", 1, "arsenal"]]});
});

test("an unreadable reward refuses the whole trigger", () => {
  /* v2.29. A cost with its reward missing is a card that charges for
     nothing — and files itself `full` for the privilege. The synthetic
     fixture is the only way to ask: Crow's Nest is the pool's ONLY card of
     this shape, so a pool-only drill cannot tell a reader that refuses
     from one that has nothing to refuse. */
  const fx = P.fxParse({name: "NEST-UNREAD", pitch: 0, tt: "Ranger Equipment - Quiver", kw: [],
    tx: "Whenever an arrow is put face-up into your arsenal from your deck, you may pay {r}. "
      + "If you do, transmogrify target hero into a goat."});
  assert.equal(fx.arsUpDeck, undefined);
  assert.ok(fx.clauses.some(c => c.st === "skip"),
    "…and the gap stays visible rather than being filed as read");
});

function nestBoard(topName){
  const nest = Object.assign({}, H.card("Crow's Nest", 0), {uid: 950});
  const held = Object.assign({}, H.card("Take Aim", 1), {uid: 900});
  const deck = [Object.assign({}, H.card(topName, 1), {uid: 901}),
                Object.assign({}, H.card("Nimblism", 1), {uid: 902})];
  return H.state({arsenal: held, deck, gear: [nest], res: 9, ap: 1, hand: []}, {},
                 {actor: 0, turnPlayer: 0, turn: 3, builds: [build(), {}]});
}

test("DRIVEN: paying puts the aim counter on the arrow; declining does not", {skip}, () => {
  /* v2.04's rule, which this whole family exists downstream of: an
     optional cost that is not paid must not fire its payload. */
  H.db();
  const open = H.execute(nestBoard("Drill Shot"), build().HPOW, "hero", -1, {});
  assert.ok(open.prompt, "the Quiver must ask");
  const paid = J.reduce(J.reduce(open, {t: "promptChoose", choice: "pay"}, 0).state,
                        {t: "promptConfirm"}, 0).state;
  const said = J.reduce(J.reduce(open, {t: "promptChoose", choice: "decline"}, 0).state,
                        {t: "promptConfirm"}, 0).state;
  assert.equal((paid.sides[0].counters[901] || {}).aim, 1, "on the ARROW, by uid");
  assert.equal(paid.sides[0].res, 8, "…and the resource was actually spent");
  assert.equal(said.sides[0].counters[901], undefined);
  assert.equal(said.sides[0].res, 9);
});

test("J50 (v7.91): the Quiver's sheet carries the arrow it asks about, and the sheet shows its face and text", {skip}, () => {
  /* The tester was asked "pay 1 to aim Infecting Shot?" with the arsenal under the sheet and no way to read the arrow.
     The question names its subject as DATA (`about`), and the sheet model draws it. */
  H.db();
  const open = H.execute(nestBoard("Drill Shot"), build().HPOW, "hero", -1, {});
  assert.ok(open.prompt && open.prompt.tag === "pay", "the Quiver must ask");
  assert.equal(open.prompt.about && open.prompt.about.uid, 901, "the arrow off the top, by uid");
  const SH = require("../ui/sheets.js");
  const m = SH.model(open.prompt, {seat: 0, names: ["You", "Foe"]}, {});
  assert.equal(m.about && m.about.name, "Drill Shot", "the sheet model names it");
  const other = SH.model(open.prompt, {seat: 1, names: ["You", "Foe"]}, {});
  assert.equal(other.about, null, "…and a seat only waiting sees no card");
});

test("DRIVEN: a NON-arrow off the top does not wake the Quiver", {skip}, () => {
  /* The printed subject, read off the type line. Both halves or the drill
     proves nothing (v3.45): a trigger that fires on nothing passes the
     negative half perfectly. */
  H.db();
  const n = H.execute(nestBoard("Nimblism"), build().HPOW, "hero", -1, {});
  assert.equal(n.prompt || null, null);
  assert.equal(n.sides[0].arsenal.uid, 901, "the control — it really did go face up");
});

test("DRIVEN: a card put face-up from HAND does not wake it either", {skip}, () => {
  /* "FROM YOUR DECK" is the printed source and it is the CALLER's answer.
     `applyAnswer`'s route puts from hand and so does `heave`, so a default
     of "deck" would fire this off every Call in the Big Guns — which is
     the exact shape of the v3.69 reload bug, one trigger over. */
  H.db();
  const nest = Object.assign({}, H.card("Crow's Nest", 0), {uid: 951});
  const arrow = Object.assign({}, H.card("Drill Shot", 1), {uid: 905});
  let g = H.state({hand: [arrow], arsenal: null, gear: [nest], res: 9, ap: 1}, {},
                  {actor: 0, turn: 3});
  g = Object.assign({}, g, {promptQ: [{tag: "pick", side: 0, src: "Call in the Big Guns",
    zone: "hand", to: "arsenal", min: 0, max: 1, faceUp: true, title: "Put it up?"}]});
  let n = J.openPrompt(g);
  n = J.reduce(J.reduce(n, {t: "promptSel", i: 0}, 0).state, {t: "promptConfirm"}, 0).state;
  assert.equal(n.sides[0].arsenal.uid, 905, "the control — it really did go up face up");
  assert.equal(n.sides[0].arsenal._faceUp, true);
  assert.equal(n.prompt || null, null, "…and no Quiver trigger fired");
});

test("DRIVEN: `if this has an aim counter` asks about THIS card", {skip}, () => {
  /* IT ASKED WHETHER ANY COUNTER BAG ON THE SIDE HELD AN AIM COUNTER — a
     strictly more generous question: one aimed arrow would have pumped
     every other arrow in the deck. Unreachable until v3.72, because Crow's
     Nest is the pool's ONLY source of aim counters and its trigger had no
     event to fire on. v3.57's rule read from the other end: when you build
     a SOURCE, ask which conditions it just made reachable. */
  H.db();
  const swing = (uid, counters) => {
    const arrow = Object.assign({}, H.card("Murkmire Grapnel", 1), {uid});
    const g = H.state({hand: [arrow], res: 9, ap: 1, deck: [], counters}, {hp: 20},
                      {actor: 0, turnPlayer: 0, turn: 3});
    return H.execute(g, arrow, "hand", 0, {}).pend.total;
  };
  assert.equal(swing(800, {}), 4, "the printed base");
  assert.equal(swing(800, {800: {aim: 1}}), 5, "its OWN counter pumps it");
  assert.equal(swing(801, {800: {aim: 1}}), 4, "another card's counter must not");
});

/* ============================================================
   BRAVO, FLATTERING SHOWMAN (v3.72)

     "Action - {r}{r}, {t}: Turn a face-down card in your arsenal
      face-up. If it has crush, it gets +2{p} and dominate this turn.
      Go again"

   HIS DECK READS 100% AND HIS HERO READ 0% — the sharpest illustration in
   the pool of why deck coverage was never the binding constraint. And it
   needed NO new machinery: Azalea's v3.71 build already turns a card face
   up, fires its triggers and stamps a conditional bonus onto it. What is
   new is the EVENT (turning is not putting) and the keyword test.
   ============================================================ */

let _bravo = null;
function bravo(){
  if(_bravo) return _bravo;
  const W = loadData();
  const h = W.HEROES.find(x => x.k === "bravo");
  _bravo = B.buildSide(h, G.parseDeck(W.DECKS.bravo), H.db(), {}, RNG.make("arsturn"), {n: 0}).b;
  return _bravo;
}

test("Bravo has a hero powCard at all, and it reads FULL", {skip}, () => {
  const b = bravo();
  assert.ok(b.HPOW, "without it `build.js` builds nothing and neither board can offer it");
  const fx = P.fxParse(b.HPOW);
  assert.equal(fx.tier, "full");
  assert.ok(fx.ga);
  assert.deepEqual(fx.ops.filter(o => o[0] === "arsTurn"),
    [["arsTurn", {ifTt: null, ifKw: "crush", pow: 2, kw: ["dominate"]}]]);
});

test("ONE reader for two heroes' grant sentence", () => {
  /* Azalea tests a TYPE and stamps a keyword; Bravo tests a KEYWORD and
     stamps power AND a keyword. Two nearly-identical regexes is where the
     drift starts (v3.41's `quotedText`, written twice, where sabotaging
     one copy left the other correct). */
  const az = P.fxParse({name: "GRANT-A", pitch: 0, tt: "Hero Ability", kw: [],
    tx: "Put a card from your arsenal on the bottom of your deck. If you do, put the "
      + "top card of your deck face-up into your arsenal. If it's an arrow, it gets "
      + "dominate until end of turn."});
  const bv = P.fxParse({name: "GRANT-B", pitch: 0, tt: "Hero Ability", kw: [],
    tx: "Turn a face-down card in your arsenal face-up. If it has crush, it gets "
      + "+2{p} and dominate this turn."});
  assert.deepEqual(az.ops.filter(o => o[0] === "arsCycle")[0][1],
    {ifTt: "arrow", ifKw: null, pow: 0, kw: ["dominate"]});
  assert.deepEqual(bv.ops.filter(o => o[0] === "arsTurn")[0][1],
    {ifTt: null, ifKw: "crush", pow: 2, kw: ["dominate"]});
});

test("the grant is matched on the LEVELLED clause", () => {
  /* A whole-card reader scans `fx.clauses` RAW, so `SYNONYMS` has not
     reached it — and `it's` levels to `it is` (v3.36), which the database
     already prints both ways. An anchor spelling only the contraction
     works today and dies the moment upstream levels the other way. */
  for(const line of ["If it's an arrow, it gets dominate until end of turn.",
                     "If it is an arrow, it gets dominate until end of turn."]){
    const fx = P.fxParse({name: "GRANT-LV-" + line.length, pitch: 0,
      tt: "Hero Ability", kw: [],
      tx: "Turn a face-down card in your arsenal face-up. " + line});
    assert.deepEqual(fx.ops.filter(o => o[0] === "arsTurn")[0][1],
      {ifTt: "arrow", ifKw: null, pow: 0, kw: ["dominate"]}, line);
  }
});

test("DRIVEN: only a card that HAS crush takes the bonus", {skip}, () => {
  /* BOTH HALVES OR THE DRILL PROVES NOTHING (v3.45). `printedKw` is the
     predicate, not `hasKw` — "if it has crush" asks whether the card
     CARRIES the keyword as printed rules text, and `hasKw` answers true
     for a card that merely mentions it (v2.84). */
  H.db();
  const b = bravo();
  const crush = b.deck.find(c => P.printedKw(c, "crush"));
  const plain = b.deck.find(c => !P.printedKw(c, "crush") && P.isAttack(c));
  assert.ok(crush && plain, "the fixture needs one of each out of his real deck");
  const turn = card => {
    const g = H.state({arsenal: Object.assign({}, card, {uid: 800}), deck: [],
                       res: 9, ap: 1, hand: []}, {},
                      {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
    return H.execute(g, b.HPOW, "hero", -1, {});
  };
  const yes = turn(crush).sides[0].arsenal, no = turn(plain).sides[0].arsenal;
  assert.equal(yes._faceUp, true);
  assert.equal(yes._arsPow, 2);
  assert.deepEqual(yes._arsKw, ["dominate"]);
  assert.equal(no._faceUp, true, "…and the non-crush card still turns up");
  assert.equal(no._arsPow, undefined);
  assert.equal(no._arsKw, undefined);
});

test("DRIVEN: a card that MENTIONS crush does not have it", {skip}, () => {
  /* `printedKw` IS THE PREDICATE, NOT `hasKw` (v2.84's three questions).
     "If it has crush" asks whether the card CARRIES the keyword as printed
     rules text; `hasKw` is deliberately loose and answers true for a card
     that merely names it.

     THE FIXTURE IS THE ONE POOL CARD THAT TELLS THEM APART: Crash and
     Bash prints "you may reveal a card WITH CRUSH from your hand" and
     carries no crush of its own. Written with an ordinary non-crush card
     the drill is SILENT under sabotage — the two predicates agree on
     every other card in the pool, so it would have tested neither
     (v3.26). */
  H.db();
  const b = bravo();
  const bait = H.card("Crash and Bash", 1);
  assert.equal(P.hasKw(bait, "crush"), true, "it does mention crush…");
  assert.equal(P.printedKw(bait, "crush"), false, "…and it does not carry it");
  const g = H.state({arsenal: Object.assign({}, bait, {uid: 807}), deck: [],
                     res: 9, ap: 1, hand: []}, {},
                    {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
  const a = H.execute(g, b.HPOW, "hero", -1, {}).sides[0].arsenal;
  assert.equal(a._faceUp, true, "it still turns face up");
  assert.equal(a._arsPow, undefined, "…and gains nothing");
  assert.equal(a._arsKw, undefined);
});

test("an unreadable half of the grant refuses the whole grant", () => {
  /* v2.29. "It gets +2{p} and lifesteal" — half a payload is not a cheap
     approximation when the half that reads is the REWARD, and a grant
     filed with its keyword quietly dropped reports the card as read.

     THE TURN-UP SURVIVES, because it is the mechanism and stands on its
     own; only the grant refuses, and its clause stays `skip` so the audit
     still says so. */
  const fx = P.fxParse({name: "GRANT-HALF", pitch: 0, tt: "Hero Ability", kw: [],
    tx: "Turn a face-down card in your arsenal face-up. If it has crush, it gets "
      + "+2{p} and lifesteal this turn."});
  const t = fx.ops.filter(o => o[0] === "arsTurn");
  assert.equal(t.length, 1, "the turn-up still reads");
  assert.equal(t[0][1], null, "…and the grant does not");
  assert.ok(fx.clauses.some(c => c.st === "skip" && /lifesteal/.test(c.t)),
    "the gap must stay visible in the audit");
});

test("DRIVEN: the +2{p} is not ALSO queued as a pump for his next attack", {skip}, () => {
  /* v2.33's Bull's Eye Bracers trap, one hero over. "IT gets +2{p}" is
     about the card in the ARSENAL, and `fxParse`'s whole-text self-pump
     fallback read the same +2 a second time and queued it as a buffNext —
     whether or not the card had crush. VALUE-DOUBLED on the fairness
     sweep's own terms.

     AND NO TOOL HERE WOULD HAVE SEEN IT: a hero powCard is not a pool
     card, so neither the audit nor the sweep ever looks at one. */
  H.db();
  const b = bravo();
  const plain = b.deck.find(c => !P.printedKw(c, "crush") && P.isAttack(c));
  const g = H.state({arsenal: Object.assign({}, plain, {uid: 801}), deck: [],
                     res: 9, ap: 1, hand: []}, {},
                    {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
  const n = H.execute(g, b.HPOW, "hero", -1, {});
  assert.equal(n.sides[0].buffNext, 0, "no card had crush — nothing may be queued");
  assert.deepEqual(n.sides[0].buffQ, []);
  assert.equal(P.fxParse(b.HPOW).self, 0, "…and the fallback must not read it at all");
});

test("DRIVEN: the stamps are spent at the swing — power AND the wall", {skip}, () => {
  /* GO ALL THE WAY TO THE OBSERVABLE. `_arsPow` and `_arsKw` on the card
     are stamps nobody reads; `pend.total` and `pend.defCap` are what the
     chain and BOTH walls are built from. */
  H.db();
  const b = bravo();
  const crush = b.deck.find(c => P.printedKw(c, "crush"));
  let g = H.state({arsenal: Object.assign({}, crush, {uid: 802}), deck: [],
                   res: 9, ap: 1, hand: []}, {},
                  {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
  const up = H.execute(g, b.HPOW, "hero", -1, {});
  const arm = Object.assign({}, up, {sides: up.sides.map((s, i) => i ? s : {...s, ap: 1, res: 9})});
  const n = H.execute(arm, up.sides[0].arsenal, "arsenal", -1, {});
  assert.equal(n.pend.total, (crush.power || 0) + 2);
  assert.deepEqual(n.pend.defCap, {n: 1, count: "hand"});
});

test("DRIVEN: he pays {r}{r} and TAPS, and keeps the action point", {skip}, () => {
  /* Three separate rules, and each has been wrong somewhere before: the
     resource cost, the tap (a STATE only his own untap step lifts, v3.48
     — a different record from the per-turn allowance) and go again as a
     GAIN (CR 5.3.5). */
  H.db();
  const b = bravo();
  const crush = b.deck.find(c => P.printedKw(c, "crush"));
  const g = H.state({arsenal: Object.assign({}, crush, {uid: 803}), deck: [],
                     res: 9, ap: 1, hand: []}, {},
                    {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
  const n = H.execute(g, b.HPOW, "hero", -1, {});
  assert.equal(n.sides[0].res, 7);
  assert.equal(n.sides[0].heroTapped, true);
  assert.equal(n.sides[0].ap, 1, "go again is a GAIN, so the point is kept");
});

test("DRIVEN: an empty or already-up arsenal does nothing", {skip}, () => {
  H.db();
  const b = bravo();
  const crush = b.deck.find(c => P.printedKw(c, "crush"));
  const board = ars => H.state({arsenal: ars, deck: [], res: 9, ap: 1, hand: []}, {},
                               {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
  const empty = H.execute(board(null), b.HPOW, "hero", -1, {});
  const already = H.execute(board(Object.assign({}, crush,
    {uid: 804, _faceUp: true, _upTurn: 3})), b.HPOW, "hero", -1, {});
  assert.equal(empty.sides[0].arsenal, null);
  assert.equal(already.sides[0].arsenal._arsPow, undefined,
    "a card already face up is not turned again, so it gains nothing");
});

test("TURNING IS NOT PUTTING — a put-only trigger sits it out", {skip}, () => {
  /* THE POOL PRINTS THE DIFFERENCE. Spire Sniping alone says "put OR
     TURNED face up"; every other arsenal trigger says "put", and Bravo's
     ability is the pool's only card that TURNS one.

     MEASURED BEFORE IT WAS CARRIED: no deck holds both a turn-up and a
     put-only trigger (Bravo is Guardian, the arrows are Ranger), so this
     is LATENT — and it is a printed distinction, so a reader that ignores
     it is reading the card wrong whether or not anything notices today.
     Same treatment v3.65 gave the ally-attack route. */
  H.db();
  const b = bravo();
  assert.equal(P.fxParse(H.card("Spire Sniping", 2)).arsenalUpTurn, true,
    "it is the one card that says TURNED");
  assert.equal(P.fxParse(H.card("Swift Shot", 1)).arsenalUpTurn, undefined,
    "…and the control, which says only PUT");
  const turnUp = card => {
    const g = H.state({arsenal: Object.assign({}, card, {uid: 805}), deck: [],
                       res: 9, ap: 1, hand: []}, {},
                      {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
    return H.execute(g, b.HPOW, "hero", -1, {}).sides[0].arsenal;
  };
  assert.equal(turnUp(H.card("Swift Shot", 1))._arsGA, undefined,
    'Swift Shot reads "when this is PUT face-up" — turning it must grant nothing');
  /* the positive control, or the assertion above passes against a body
     that never fires an arsenal trigger at all */
  const put = H.execute(H.state({arsenal: null, deck: [], res: 9, ap: 1,
    hand: [Object.assign({}, H.card("Swift Shot", 1), {uid: 806})]}, {},
    {actor: 0, turn: 3, builds: [b, {}]}), b.HPOW, "hero", -1, {});
  const g2 = Object.assign({}, put, {promptQ: [{tag: "pick", side: 0, src: "probe",
    zone: "hand", to: "arsenal", min: 0, max: 1, faceUp: true, title: "up?"}]});
  const answered = J.reduce(J.reduce(J.openPrompt(g2), {t: "promptSel", i: 0}, 0).state,
                            {t: "promptConfirm"}, 0).state;
  assert.equal(answered.sides[0].arsenal._arsGA, true,
    "PUT face up, the same card's trigger does fire");
});
