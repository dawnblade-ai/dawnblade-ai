/* ============================================================
   THE WITNESS (ALPHA P1) — tools/witness.js counts what self-play RESOLVED

   The census reads the engine's own record: `effects.runOps` calls the context's optional `tap` for every op it
   resolves, and the witness hands that tap in. These drills hold three claims:
   1. a known card's clause is COUNTED: Kayo's Wild Ride prints "When this attacks, draw a card, then discard a random
      card", it is played in the Steady Kayo–Fai game, and its draw op is credited to it, so the clause reads "fired";
   2. a clause the parser reads WITHOUT ops is "untracked", never "never fired" (the census does not claim what it
      cannot see);
   3. the pilot's own search does not count: a Sharp game credits the SAME order of ops as the real transitions,
      not the thousands of hypothetical reduces its search makes.
   Sabotaged once (the tap line in runOps removed): drill 1 fails with Wild Ride's clause at "never".
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const W = require("../tools/witness.js");

const res = W.census({a: ["kayo"], b: ["fai"], seeds: 1, steady: true});
const out = W.report(res, {seeds: 1, steady: true});
const kayo = out.json.decks.kayo.cards;

test("witness: Wild Ride's attack clause is counted as fired, from its own resolved ops", () => {
  const wr = kayo.find(c => c.name === "Wild Ride");
  assert.ok(wr && wr.played > 0, "Wild Ride is played in the Steady Kayo-Fai game");
  assert.ok((wr.ops.draw || 0) >= 1, "its draw op is credited to it");
  const cl = wr.clauses.find(c => /^When this attacks, draw a card/.test(c.t));
  assert.equal(cl.verdict, "fired");
  assert.ok(cl.fired >= 1);
});

test("witness: a clause read without ops is untracked, never 'never fired'", () => {
  const bh = kayo.find(c => c.name === "Bear Hug");
  const cl = bh.clauses.find(c => /^Play this only if/.test(c.t));
  assert.equal(cl.verdict, "untracked");
});

test("witness: the census games are clean and the search is not counted", () => {
  assert.equal(res.meta.stalls, 0);
  assert.equal(res.meta.errors, 0);
  const sharp = W.census({a: ["kayo"], b: ["fai"], seeds: 1});
  assert.ok(sharp.meta.ops > 0 && sharp.meta.ops < 5 * res.meta.ops,
    `Sharp credits ${sharp.meta.ops} ops against Steady's ${res.meta.ops}: the search's reduces would be thousands`);
});

/* P12b — PRINTED GO AGAIN IS A FLAG, NOT AN OP. `fxParse(c).ga` is applied in place, so before P12b every card printing
   "Go again" read NEVER FIRED (91 of 91 lines at v7.97). The witness now credits `ga` once per play of a card whose own go
   again is printed and unconditional. Sabotaged (the `printedGa` credit line in observe removed): Fai's cards read "never". */
test("witness P12b: a card's printed go again is credited each time it is played", () => {
  const fai = out.json.decks.fai.cards.filter(c => c.played && c.clauses.some(x => /^Go again$/i.test(x.t)));
  assert.ok(fai.length >= 3, "Fai plays go-again cards in the Steady Kayo-Fai game");
  for(const c of fai){
    assert.ok((c.ops.ga || 0) >= c.played, `${c.name}: ga ${c.ops.ga || 0} for ${c.played} plays`);
    assert.equal(c.clauses.find(x => /^Go again$/i.test(x.t)).verdict, "fired", c.name);
  }
});

/* P12b — AN ABILITY'S GO AGAIN BELONGS TO THE ABILITY, AND "bp"+uid NAMES ITS CARD. Cutty Shark prints "Go again" on its
   Once per Turn line, so PLAYING it earns no go again; activating that line ("bp"+uid) does, and is credited to Cutty
   Shark. Limpit's own swing ("Attack. Go again") does; Swabbie's ("Attack") does not. Sabotaged (`abilityGa` dropped from
   the play test; the "bp" strip in `cardByUid` removed): each fails. */
test("witness P12b: abilities are credited to their card, and only their own go again counts", () => {
  const S = require("../tools/selfplay.js");
  const g = S.match("gravy", "kayo", 1, 0);
  const all = [].concat(...g.sides.map(sd => [].concat(sd.deck || [], sd.hand || [])));
  const card = n => { const c = all.find(x => x.name === n); assert.ok(c, n + " is in Gravy's deck"); return c; };
  const cutty = card("Cutty Shark, Quick Clip"), limpit = card("Limpit, Hop-a-long"), swab = card("Swabbie");
  const g2 = {sides: [{gear: [], board: [{uid: 901, kind: "ally", card: cutty}, {uid: 902, kind: "ally", card: limpit},
    {uid: 903, kind: "ally", card: swab}]}, {gear: [], board: []}]};
  assert.equal(W.cardByUid(g2, "bp901"), cutty, "the ability's uid names Cutty Shark");
  assert.equal(W.cardByUid(g2, 902), limpit, "a board ally's own uid names its card");
  assert.equal(W.printedGa(g2, {t: "play", uid: cutty.uid}, cutty), false, "playing Cutty Shark earns no go again");
  assert.equal(W.printedGa(g2, {t: "activate", uid: "bp901"}, cutty), true, "its Once per Turn line does");
  assert.equal(W.printedGa(g2, {t: "activate", uid: 902}, limpit), true, "Limpit's swing goes again");
  assert.equal(W.printedGa(g2, {t: "activate", uid: 903}, swab), false, "Swabbie's does not");
});

/* P12b — AN ABILITY'S OPS ARE ITS CARD'S. `runOps` names an activated ability's ops after its powCard ("Knucklehead —
   ability"), so before P12b Knucklehead's "your base {i} is the number rolled" read NEVER FIRED while it resolved every
   activation. Sabotaged (the " — ability" fold removed): Knucklehead's ops read empty. */
test("witness P12b: an equipment ability's ops are credited to the equipment", () => {
  const r = W.census({a: ["kayo"], b: ["bravo"], seeds: 1});
  const k = r.C["Knucklehead"];
  assert.ok(k && k.activated > 0, "Sharp's Kayo activates Knucklehead");
  assert.ok((k.ops.intRoll || 0) > 0, "its roll is credited to Knucklehead: " + JSON.stringify(k.ops));
  assert.ok(!r.C["Knucklehead \u2014 ability"], "and not to a powCard name");
  /* Death Dealer's "... If you do, draw a card. Go again": the go again sits past the first sentence, where `pow.ga`
     does not look; the engine asks the powCard's parse, and so does the witness. Sabotaged (back to `pow.ga`): false. */
  const S = require("../tools/selfplay.js");
  const g = S.match("azalea", "kayo", 1, 0), dd = g.sides[0].gear.find(x => x.name === "Death Dealer");
  assert.ok(dd, "Azalea carries Death Dealer");
  assert.equal(W.printedGa(g, {t: "activate", uid: dd.uid}, dd), true, "Death Dealer's ability goes again");
});

/* P12b — A CRUSH RIDER ANSWERS TO ITS INNER OPS. Sabotaged (the crushRider unwrap removed): the kind reads crushRider. */
test("witness P12b: a crush clause's kinds are the ops it wraps", () => {
  assert.deepEqual(W.clauseKinds("Crush - When this deals 4 or more damage to a hero, they discard a card."), ["foeDiscard"]);
});

/* THE WITNESS'S FIRST FIND (v7.95): a discard cost and a pitch cannot spend the same card. Sharp's Arakni (seed 8199,
   vs Iyslander) reached an attack reaction window holding ONE card, an Assassin card pitching 1, with 0 resources, under
   a Frostbite (+1): its hero ability costs "Discard an Assassin card" plus 1. `legal` counted that card as the pitch too,
   so the seat activated, discarded, could not pay, cancelled, and looped to the step limit. Replays the real game to the
   first such activation and asks `legal` again. Sabotaged (judge's `abPayCeiling` back to the whole-hand ceiling): the
   activation is allowed again and this fails. */
test("witness find: an activation whose only pitch is the card its discard cost spends is refused", () => {
  const S = require("../tools/selfplay.js");
  const g = S.match("arakni", "iyslander", 8199, 0);
  let snap = null;
  const halt = {};
  try {
    S.play(g, 4000, {act: (n, s) => S.SP.act(n, s, {search: true}), observe(b, n, a, s){
      if(s === 0 && a.t === "payCancel" && b.pending && b.pending.card && b.pending.card.uid === "hpow"){ snap = b; throw halt; }
    }});
  } catch(e){ if(e !== halt) throw e; }
  /* the fixed engine never reaches the cancel; find the position by its shape instead. v8.17 (On the Horizon's look
     fires at the wall) re-routed seed 8199 past it; seed 8269 reaches the same shape: one Assassin card in hand, no
     resources, priority in her reaction window, and a hero power whose discard cost would spend the only pitch. */
  if(!snap){
    try {
      S.play(S.match("arakni", "iyslander", 8269, 0), 4000, {act: (n, s) => S.SP.act(n, s, {search: true}), observe(b, n, a, s){
        const sd = b.sides[0];
        if(b.turnPlayer === 0 && sd.res === 0 && (sd.hand || []).length === 1 && /Assassin/.test(sd.hand[0].tt || "")
           && b.step === "reaction" && b.pend && b.priority === 0
           && !/no activated|spent/.test(S.J.legal(b, {t: "activate", from: "hero", uid: "hpow"}, 0) || "")){ snap = b; throw halt; }
      }});
    } catch(e){ if(e !== halt) throw e; }
  }
  assert.ok(snap, "the game reaches Arakni's one-card reaction window");
  const why = S.J.legal(snap, {t: "activate", from: "hero", uid: "hpow"}, 0);
  assert.ok(why && /cannot raise it/.test(why), "refused: " + why);
});
