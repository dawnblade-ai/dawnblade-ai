/* ============================================================
   NO OP TAKES A CARD CHOICE AWAY FROM ITS CHOOSER (Alpha M6 — the sweep of J28)

   J28 (fixed v7.33): Mark of the Black Widow's "they banish a card from their hand" took the BACK of the tester's
   hand with no sheet — the engine chose for the foe. The sweep asked every op that moves a card out of a seat's
   hand, deck, graveyard, banished zone, soul or arsenal one question, and the only legal answers are:

     random     the text says "at random": the seeded stream is consumed (rng.js — every draw stores it back)
     top        the text names the top of a deck: positional, nothing to choose
     arsenal    an arsenal holds one card: nothing to choose
     asks       a choice remains: a `prompts.js` sheet addressed to the chooser the text names, and nothing moves
                until it is answered — the victim for "they discard / banish / put", the actor for their own

   It found one: Boulder Drop's crush ("they put a card from their hand on top of their deck") took the back of the
   hand, an approximation carried since v3.16 that said so in its own comment. It asks now (`foeHandToDeck`).

   THE CENSUS IS DRIVEN, NOT A TABLE OF REGEXES. Every distinct op the pinned pool's parses emit runs once through
   the real `runOps` on one rich board (four distinct cards in each hand and deck, a graveyard, a banished zone, a
   soul and an arsenal on both seats), and what LEFT each zone is read off the state. An op that took a card with no
   sheet must be in the ledger below with the property its class promises; one that is not fails, by name. The
   scan is proved alive on synthetic states first, because a census aimed at the wrong shape passes by finding
   nothing (v3.00, v4.07). Sabotage: restore `foeHandToDeck`'s old branch (no sheet) — the census names it.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../engine/parser.js");
const C = require("../engine/cards.js");
const E = require("../engine/effects.js");
const PM = require("../engine/prompts.js");
const INV = require("../engine/invariants.js");
const H = require("./helpers/judged.js");
const J = H.J;

const skip = !H.hasDb() && "no cached card database";

/* ---- THE LEDGER: every op that may move a card with no sheet, and why that is not a choice ---- */
const NO_CHOICE = {
  discardRandom: "random",   /* Bare Fangs, Pulping: "discard a random card" */
  intimidate:    "random",   /* Sadistic Scowl: intimidate pulls a card at random (`intimidateFoe`) */
  draw:          "top",
  banTop:        "top",      /* Pull from Beyond */
  foeBanishTop:  "top",      /* Art of Desire */
  deckDestroy:   "top",
  foeDeckDestroy:"top",
  revColorPitch: "top",      /* Saltwater Swell: the revealed top card */
  arsCycle:      "top",      /* Azalea: the arsenal card under, the top card up */
  allArsBottom:  "arsenal",  /* Fault Line */
  foeArsBanish:  "arsenal",  /* Plundersong Gloomblade */
  foeArsBottom:  "arsenal",  /* Disable */
  foeArsDestroy: "arsenal"   /* Loot the Arsenal, Wreck Havoc */
};
/* the ops whose choice is a sheet, and WHO the text says chooses (0 = the actor, 1 = the other seat) */
const ASKS = {foeDiscard: 1, foeBanish: 1, foeHandToDeck: 1, foeDiscardUnlessReveal: 1, selfDiscard: 0};

const ZONES = ["hand", "deck", "grave", "banish", "soul"];
let u = 0;
const v = (tag, pitch) => ({uid: tag + (++u), name: "Probe " + tag + u, pitch: pitch || 1, power: 2, def: 2, cost: 0,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []});
function board(seed){
  const mk = s => ({name: s ? "Them" : "You", hp: 20, res: 9, ap: 1,
    hand: [v("h"), v("h", 2), v("h", 3), v("h")], deck: [v("d"), v("d", 2), v("d", 3), v("d")],
    grave: [v("g"), v("g", 2), v("g", 3)], banish: [v("b"), v("b", 2)], soul: [v("s"), v("s", 2)], arsenal: v("a")});
  const g = H.state(mk(0), mk(1), {actor: 0, turnPlayer: 0, turn: 3, seed: seed || "takecensus"});
  return Object.assign(g, {phase: "action", step: "layer", priority: 0, passed: [], lastDmg: 9});
}

/* WHAT LEFT WHICH ZONE, per seat: [{seat, zone, uid, at}] — `at` is the card's index in the zone before. */
function taken(a, b){
  const out = [];
  for(let s = 0; s < 2; s++){
    for(const z of ZONES){
      const after = new Set((b.sides[s][z] || []).map(c => c && c.uid));
      (a.sides[s][z] || []).forEach((c, at) => { if(c && !after.has(c.uid)) out.push({seat: s, zone: z, uid: c.uid, at}); });
    }
    const aa = a.sides[s].arsenal, ba = b.sides[s].arsenal;
    if(aa && !(ba && ba.uid === aa.uid)) out.push({seat: s, zone: "arsenal", uid: aa.uid, at: 0});
  }
  return out;
}
/* THE RULE, as one pure judgement over a before/after pair: null when legal, else why. */
function verdict(kind, a, b){
  const t = taken(a, b);
  const asked = (b.promptQ || []).length > (a.promptQ || []).length;
  if(!t.length) return null;
  const cls = NO_CHOICE[kind];
  if(ASKS[kind] != null && !cls)
    return kind + " moved " + t.map(x => x.seat + "." + x.zone).join(", ") + " although its choice is a sheet" + (asked ? " (and it asked too)" : "");
  if(!cls) return kind + " took " + t.map(x => "seat " + x.seat + "'s " + x.zone + " card #" + x.at).join(", ") +
    " with no sheet, and it is neither random nor positional — the chooser the text names must be asked";
  if(cls === "random" && JSON.stringify(a.rng) === JSON.stringify(b.rng))
    return kind + " is ledgered random but consumed no randomness";
  if(cls === "top"){
    for(const x of t){
      if(x.zone === "arsenal" && kind === "arsCycle") continue;
      const n = t.filter(y => y.seat === x.seat && y.zone === x.zone).length;
      if(x.zone !== "deck" || x.at >= n) return kind + " is ledgered top-of-deck but took seat " + x.seat + "'s " + x.zone + " card #" + x.at;
    }
  }
  if(cls === "arsenal" && t.some(x => x.zone !== "arsenal"))
    return kind + " is ledgered arsenal-only but took from " + t.filter(x => x.zone !== "arsenal").map(x => x.zone).join(", ");
  return null;
}

/* Every DISTINCT op instance the pool's parses emit (every list of ops, however deep it sits in the parse). */
function poolOps(){
  const raw = require("../data/pool.js");
  const db = H.db();
  const seen = new Map();
  const walk = (x, name, d) => {
    if(d > 14 || x == null || typeof x !== "object") return;
    if(Array.isArray(x)){
      const isOps = x.length && x.every(e => Array.isArray(e) && typeof e[0] === "string");
      for(const e of x){
        if(isOps){ const key = JSON.stringify(e); if(!seen.has(key)) seen.set(key, {op: e, name}); }
        walk(e, name, d + 1);
      }
      return;
    }
    for(const val of Object.values(x)) walk(val, name, d + 1);
  };
  for(const r of raw){
    if(!r || !r.name) continue;
    const c = C.resolveEntry(db, {name: r.name, p: r.pitch === "" || r.pitch == null ? 0 : +r.pitch, code: null, q: 1});
    if(c) walk(P.fxParse(c), c.name, 0);
  }
  return [...seen.values()];
}

/* ---- 1. THE SCAN IS ALIVE ------------------------------------------------ */

test("the verdict is ALIVE: a non-random hand take with no sheet is named; each ledgered class is checked for its property", () => {
  const a = board("alive");
  const back = JSON.parse(JSON.stringify(a)); back.sides[1].hand.pop(); back.sides[1].grave.unshift(a.sides[1].hand[3]);
  assert.match(verdict("probeTake", a, back) || "", /neither random nor positional/, "an unledgered take is a finding");
  assert.match(verdict("foeHandToDeck", a, back) || "", /its choice is a sheet/, "a sheet-op that moves anyway is a finding");
  assert.match(verdict("discardRandom", a, back) || "", /consumed no randomness/, "random must spend the stream");
  const mid = JSON.parse(JSON.stringify(a)); mid.sides[0].deck.splice(2, 1);
  assert.match(verdict("banTop", a, mid) || "", /took seat 0's deck card #2/, "top-of-deck must be the top");
  const top = JSON.parse(JSON.stringify(a)); top.sides[0].deck.shift();
  assert.equal(verdict("banTop", a, top), null, "and the top card is legal");
  assert.equal(verdict("probeTake", a, JSON.parse(JSON.stringify(a))), null, "taking nothing is no finding");
});

/* ---- 2. THE CENSUS ------------------------------------------------------- */

test("CENSUS: no op in the pool takes a non-random, non-positional card choice away from its chooser", {skip}, () => {
  const ops = poolOps();
  const kinds = new Set(ops.map(o => o.op[0]));
  /* THE DENOMINATOR IS ASSERTED TOO (v2.47): a census that stops finding ops reports zero faults perfectly. */
  assert.ok(kinds.size >= 80, "the census found " + kinds.size + " op kinds — too few to be walking the pool");
  const bad = [], movers = new Set(), askers = new Set();
  for(const {op, name} of ops){
    const a = board();
    let b;
    try { b = H.runOps(a, [op], name); } catch(e){ continue; }   /* an op this board cannot host proves nothing either way */
    const why = verdict(op[0], a, b);
    if(why) bad.push(name + ": " + why);
    if(taken(a, b).length) movers.add(op[0]);
    if((b.promptQ || []).length > (a.promptQ || []).length) askers.add(op[0]);
  }
  assert.deepEqual(bad, [], "an op chose a card for a seat the text gives the choice to");
  /* and the scan reached the families it exists for: something random, something positional, every asker */
  for(const k of ["discardRandom", "intimidate", "banTop", "foeArsDestroy"]) assert.ok(movers.has(k), k + " was never driven to move a card");
  for(const k of Object.keys(ASKS)) assert.ok(askers.has(k), k + " never asked — is it still in the pool?");
});

/* ---- 3. EACH ASKER ASKS THE RIGHT SEAT, AND ONLY WHEN THERE IS A CHOICE ---------- */

test("each asker's sheet is addressed to the chooser the text names, offers the hand, and moves nothing yet", {skip}, () => {
  H.db();
  for(const [kind, who] of Object.entries(ASKS)){
    const a = board();
    const b = J.openPrompt(H.runOps(a, [[kind, 1]], "Probe " + kind));
    assert.ok(b.prompt && b.prompt.tag === "pick", kind + ": a pick sheet opens");
    assert.equal(b.prompt.side, who, kind + ": addressed to seat " + who);
    assert.deepEqual(b.prompt.cards.map(c => c.uid), a.sides[who].hand.map(c => c.uid), kind + ": the chooser's whole hand");
    assert.deepEqual(taken(a, b), [], kind + ": nothing moves before the answer");
    assert.ok(J.legal(b, {t: "promptSel", i: 0}, 1 - who), kind + ": the other seat cannot answer it");
  }
});

test("DRIVEN: Boulder Drop's crush — the victim picks the card that goes on top (the census's find; CR 1.8.6)", {skip}, () => {
  H.db();
  let n = J.openPrompt(H.runOps(board("boulder"), [["foeHandToDeck", 1]], "Boulder Drop"));
  const want = n.prompt.cards[1].uid;   /* NOT the back of the hand, the card the engine used to take */
  n = J.reduce(n, {t: "promptSel", i: 1}, 1).state;
  n = J.reduce(n, {t: "promptConfirm"}, 1).state;
  assert.equal(n.sides[1].deck[0].uid, want, "the card THEY chose is on top of their deck");
  assert.equal(n.sides[1].hand.length, 3, "and only it left the hand");
  assert.deepEqual(INV.errors(n), []);
  const one = board("boulder1"); one.sides[1].hand = [one.sides[1].hand[0]];
  const m = H.runOps(one, [["foeHandToDeck", 1]], "Boulder Drop");
  assert.ok(!m.promptQ.length, "one card is no choice — no sheet (v3.55)");
  assert.equal(m.sides[1].deck[0].uid, one.sides[1].hand[0].uid, "and it goes on top");
});

/* ---- 4. A SEAT NOBODY SITS IN ANSWERS AS THE ENGINE USED TO TAKE (the ladder measures the route) ---- */

test("the AI and the dummy answer a victim's sheet with the back of the hand — the card taken before it asked", {skip}, () => {
  H.db();
  for(const kind of Object.keys(ASKS)){
    const b = J.openPrompt(H.runOps(board(), [[kind, 1]], "Probe " + kind));
    assert.ok(E.victimPick(b.prompt, b), kind + ": a victim's (or a discarder's) sheet");
    const want = PM.promptDiscardDefault(b.prompt);
    assert.deepEqual(want, [b.prompt.cards.length - 1], kind + ": the back of the hand");
    assert.deepEqual(J.autoAnswer(b), {t: "promptSel", i: want[0]}, kind + ": the seat policy picks it");
  }
  /* the control: a seat's OWN "put a card from your hand on top of your deck" (Stroke of Foresight) on its own turn is
     not a victim's sheet — its answer is the seat policy's ordinary pick, unchanged */
  const own = J.openPrompt(H.runOps(board(), [["pickPrompt", {zone: "hand", to: "deckTop", min: 1, max: 1}]], "Probe Stroke"));
  assert.equal(own.prompt.side, 0);
  assert.equal(E.victimPick(own.prompt, own), false, "its own pick, on its own turn");
  assert.deepEqual(J.autoAnswer(own), {t: "promptSel", i: 0});
});

/* ---- 5. A COST'S DISCARD IS THE PAYER'S, OR RANDOM -------------------------- */

test("every additional-cost discard in the pool prints \"random\" — the non-random branch would be the engine's pick", {skip}, () => {
  /* `payAddCost`'s non-random branch takes the LOWEST-VALUE card for the payer: a choice made for them. No pool card
     reaches it today (Savage Feast prints "a random card"); the day one does, it needs the payer's sheet first. */
  const raw = require("../data/pool.js");
  const db = H.db();
  const found = [];
  for(const r of raw){
    if(!r || !r.name) continue;
    const c = C.resolveEntry(db, {name: r.name, p: r.pitch === "" || r.pitch == null ? 0 : +r.pitch, code: null, q: 1});
    const ac = c && P.fxParse(c).addCost;
    if(ac && ac.discard) found.push([c.name, !!ac.random]);
  }
  assert.ok(found.length >= 1, "the census found no additional-cost discard at all — is it reading the parse?");
  assert.deepEqual(found.filter(([, rnd]) => !rnd), [], "a non-random additional-cost discard would be chosen by the engine");
});
