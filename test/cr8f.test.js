/* ============================================================
   CHAPTER 8 OF THE CR, PART 6 (section 5, rules 25 to 52: become,
   create a card, equip, transcend, retrieve, return to the brood),
   ASKED OF THE ENGINE (P5g4c).

   Each is asked through the real effects context (`H.runOps`,
   `H.execute`, `beginEndPhase`, `sweepGear`) and the real sheet
   (`J.openPrompt`). One was WRONG and is fixed here: a retrieve offered
   a dagger with both hands already holding a weapon, so Arakni could
   pay {r} for a third (CR 8.5.51a: a card that cannot be equipped
   cannot be paid for). `game.equipWhy` is now the one answer for a
   token equip and a retrieve (CR 8.5.41b, 8.5.41c). What the pool never
   prints is in tools/approx.js: `become-only-the-brood` (8.5.25b-d),
   `transform-never-asked` (8.5.36), `exchange-never-printed` (8.5.49).
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("./helpers/judged.js");
const J = H.J;
const G = require("../engine/game.js");
const B = require("../engine/build.js");
const E = require("../engine/effects.js");
const CR = require("../data/cr.js");
const {loadData} = require("./helpers/extract.js");
const crText = n => CR.rows.find(r => r.r === n).t;

const skip = !H.hasDb() && "no cached card database";
const mk = (n, p, u) => Object.assign({}, H.card(n, p), {uid: u});
const feedOf = g => (g.feed || []).map(f => typeof f === "string" ? f : (f && f.t) || "").join(" | ");
const unwrap = o => (o && o.game) || o;

/* ---- BECOME, AND RETURN TO THE BROOD (CR 8.5.25, 8.5.52) --------------- */

let _arakni = null;
function arakni(){
  if(_arakni) return _arakni;
  const W = loadData(), h = W.HEROES.find(x => x.k === "arakni");
  _arakni = B.buildSide(h, G.parseDeck(W.DECKS.arakni), H.db(), {}, H.RNG.make("cr8f"), {n: 0}).b;
  return _arakni;
}
const brood = (b, marked, life) => H.state({hp: life || 20}, {marked: marked ? 1 : 0},
  {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}], seed: "cr8f"});
const endPhase = g => E.beginEndPhase(g, 0, H.db());

test("becoming an Agent takes the Agent's printed ability INSTEAD of Arakni's, and keeps her life (CR 8.5.25, 8.5.25a, 8.5.25e)", {skip}, () => {
  assert.match(crText("8.5.25"), /loses all existing properties and gets all of the copyable properties/);
  assert.match(crText("8.5.25e"), /value of \*/);
  const home = arakni();
  assert.equal(home.stealthMarkedBuff, 1, "fixture: Web of Deceit's own passive is on the home build");
  const out = endPhase(brood(home, true, 17));
  const now = out.game.builds[0];
  assert.notEqual(now.heroRec.n, "Arakni, Web of Deceit", "she became an Agent");
  assert.match(now.heroRec.n, /^Arakni, /);
  /* 8.5.25a: the Agent's PRINTED line replaces hers — Web of Deceit's passive is gone, not doubled up beside it */
  assert.equal(now.stealthMarkedBuff, 0, "the home hero's passive was kept beside the Agent's");
  assert.equal(now.becomeAgent, "", "…and so was her become");
  assert.equal(now.returnToBrood, true, "the Agent's own printed line is read");
  /* 8.5.25e: an Agent prints life "*", so the life is the original's — untouched, and so is intellect */
  assert.equal(out.game.sides[0].hp, 17, "the life total moved on a become");
  assert.equal(now.int, home.int, "intellect moved on a become");
});

test("returning to the brood ends the become: Arakni's own line is back (CR 8.5.52)", {skip}, () => {
  assert.match(crText("8.5.52"), /existing become\/copy effects that apply to the player's hero cease to exist/);
  const agent = endPhase(brood(arakni(), true)).game.builds[0];
  assert.ok(agent._brood, "fixture: not an Agent");
  /* nobody marked at the next end phase: she returns and does not become again */
  const out = endPhase(brood(agent, false, 15));
  const back = out.game.builds[0];
  assert.equal(back._brood, null, "the become still applies");
  assert.equal(back.stealthMarkedBuff, 1, "Web of Deceit's passive is not back");
  assert.equal(back.becomeAgent, "chaos", "…nor her become");
  assert.equal(out.game.sides[0].hp, 15, "the return moved the life total");
  assert.match(feedOf({feed: out.msgs}), /back to the brood/);
});

/* ---- CREATE A CARD (CR 8.5.40) ---------------------------------------- */

test("a created card is the printed card, new, in the named zone, and counts as created (CR 8.5.40, 8.5.40a, 8.5.40b, 8.5.40c)", {skip}, () => {
  assert.match(crText("8.5.40b"), /does not have to be included in a player's card-pool/);
  const g0 = H.state({name: "Kayo", deck: [], banish: []}, {name: "Them"}, {turn: 5});
  const g = unwrap(H.runOps(g0, [["mkBanish", "crouching tiger"]], "Pouncing Paws"));
  const sd = g.sides[0], made = sd.banish[0];
  assert.equal(sd.banish.length, 1, "8.5.40: one card, into the banished zone");
  const printed = H.card("Crouching Tiger");
  assert.equal(made.name, "Crouching Tiger", "the printed name, not the clause's lowercase");
  for(const f of ["power", "cost", "def", "pitch", "tt"]) assert.deepEqual(made[f], printed[f], "8.5.40a: " + f + " is not the printed one");
  assert.ok(made.uid && made.uid !== printed.uid, "8.5.40b: a new object with its own uid");
  assert.equal(sd.deck.length, 0, "8.5.40b: made from nothing — no deck card moved");
  assert.equal(made._playTurn, 5, "8.5.40c: the play-this-turn effect is on the card as it enters");
  assert.equal(sd.hist.made, 1, "the seat has created a card this turn (Fluid Motion asks this)");
});

/* ---- EQUIP (CR 8.5.41) ------------------------------------------------ */

const chelicera = g => (g.sides[0].gear || []).filter(c => c.name === "Graphene Chelicera");

test("an equipped token goes into the zone its subtype names, as a permanent (CR 8.5.41, 8.5.41a, 8.5.41d)", {skip}, () => {
  assert.match(crText("8.5.41d"), /create that token, then equip it/);
  const g = unwrap(H.runOps(H.state({name: "Arakni", gear: []}, {name: "Them"}), [["equipTok", "graphene chelicera"]], "Orb-Weaver Spinneret"));
  const got = chelicera(g);
  assert.equal(got.length, 1, "the token is in the gear (weapon) zone");
  assert.equal(G.slotOf(got[0]).z, "1h", "8.5.41a: the zone comes off its 1H subtype");
  assert.equal(G.handsFree(g.sides[0].gear), 1, "it holds one hand");
  assert.equal((g.sides[0].board || []).length, 0, "and not on the board as an aura-like permanent");
});

test("only an object with an equipment subtype can be equipped, and only into an empty zone (CR 8.5.41b, 8.5.41c)", {skip}, () => {
  assert.match(crText("8.5.41b"), /1H, 2H, Arms, Chest, Heads, Legs, Off-Hand, or Quiver/);
  assert.match(crText("8.5.41c"), /the zone is empty/);
  const dagger = mk("Mark of the Huntsman", 0, "d1"), tok = H.card("Graphene Chelicera");
  assert.equal(G.equipWhy([], tok), null, "a 1H token into two empty hands");
  assert.equal(G.equipWhy([dagger], tok), null, "one hand still free");
  assert.equal(G.equipWhy([dagger, mk("Mark of the Huntsman", 0, "d2")], tok), "no free hand", "both weapon zones taken");
  assert.equal(G.equipWhy([dagger, {...mk("Mark of the Huntsman", 0, "d2"), destroyed: true}], tok), null,
    "a destroyed piece holds no zone");
  assert.equal(G.equipWhy([], {name: "Bare", tt: "Generic Weapon", ty: ["Generic", "Weapon"]}), "it has no subtype that can be equipped");
  assert.equal(G.equipWhy([], H.card("Ponder", 3)), "it has no subtype that can be equipped", "an action card");
  /* "the zone is empty": an armour zone holds one piece; a 2H weapon needs both hands (two zones, both empty) */
  const head = {name: "Helm", tt: "Generic Equipment - Head", ty: ["Generic", "Equipment", "Head"]};
  assert.equal(G.equipWhy([head], {...head, name: "Helm 2"}), "its head zone is taken");
  const twoH = {name: "Big", tt: "Generic Weapon - Sword (2H)", ty: ["Generic", "Weapon", "Sword", "2H"]};
  assert.equal(G.equipWhy([dagger], twoH), "no free hand", "a two-hander needs BOTH zones empty");
});

test("a token that cannot be equipped is not made at all (CR 8.5.41d, 8.5.41e)", {skip}, () => {
  assert.match(crText("8.5.41e"), /does not become a permanent/);
  const full = [mk("Mark of the Huntsman", 0, "d1"), mk("Mark of the Huntsman", 0, "d2")];
  const g0 = H.state({name: "Arakni", gear: full}, {name: "Them"});
  const g = unwrap(H.runOps(g0, [["equipTok", "graphene chelicera"]], "Orb-Weaver Spinneret"));
  const sd = g.sides[0];
  assert.equal(chelicera(g).length, 0, "a third weapon was equipped");
  assert.deepEqual(sd.gear.map(c => c.uid), ["d1", "d2"], "the gear changed");
  for(const z of ["board", "grave", "banish", "hand"]) assert.equal((sd[z] || []).length, 0, "the token was made into " + z);
  assert.match(feedOf(g), /no free hand for Graphene Chelicera/);
});

test("an equipped token that ceases to exist is equipped nowhere, and its hand is free (CR 8.5.41f)", {skip}, () => {
  assert.match(crText("8.5.41f"), /no longer equipped to any zones/);
  const g1 = unwrap(H.runOps(H.state({name: "Arakni", gear: [mk("Mark of the Huntsman", 0, "d1")]}, {name: "Them"}),
    [["equipTok", "graphene chelicera"]], "Orb-Weaver Spinneret"));
  const t = chelicera(g1)[0];
  assert.ok(t, "fixture: the token was not equipped");
  const gone = {...g1, sides: g1.sides.map((s, i) => i ? s : {...s, gear: s.gear.map(c => c.uid === t.uid ? {...c, destroyed: true} : c)})};
  const sd = E.sweepGear(gone, 0).game.sides[0];
  assert.equal(chelicera({sides: [sd]}).length, 0, "the token is still equipped");
  assert.ok(!(sd.grave || []).some(c => c.uid === t.uid), "a token was filed into the graveyard");
  assert.equal(G.handsFree(sd.gear), 1, "its hand is not free again");
});

/* ---- RETRIEVE (CR 8.5.51) --------------------------------------------- */

const RETRIEVE = [["pickPrompt", {zone: "grave", to: "gear", filter: {tt: "\\bdagger\\b"}, min: 0, max: 1, cost: 1,
  equipStamp: true, title: "Retrieve from your graveyard?", hint: "Pay {r} to equip it."}]];

test("retrieve offers a dagger that can be equipped, for {r} (CR 8.5.51)", {skip}, () => {
  assert.match(crText("8.5.51"), /may pay \{r\} to equip the card/);
  const g0 = H.state({name: "Arakni", gear: [mk("Mark of the Huntsman", 0, "d1")], grave: [mk("Mark of the Huntsman", 0, "d2")]}, {name: "Them"});
  const g = J.openPrompt(unwrap(H.runOps(g0, RETRIEVE, "Up Sticks and Run")));
  assert.ok(g.prompt, "no retrieve sheet with a hand free");
  assert.deepEqual(g.prompt.cards.map(c => c.uid), ["d2"], "the dagger is offered");
  assert.equal(g.prompt.cost, 1, "for {r}");
});

test("retrieve does NOT offer a dagger with both hands full, so {r} is never paid (CR 8.5.51a) — THE FIX", {skip}, () => {
  assert.match(crText("8.5.51a"), /cannot choose to pay \{r\}/);
  /* The loop the fix is about: one Mark destroyed itself to mark, a Graphene Chelicera took its hand, and Up Sticks
     and Run asks for the Mark back. Before P5g4c the sheet offered it and the dagger came back as a third weapon. */
  const tok = {...H.card("Graphene Chelicera"), uid: "tok1"};
  const g0 = H.state({name: "Arakni", gear: [mk("Mark of the Huntsman", 0, "d1"), tok], grave: [mk("Mark of the Huntsman", 0, "d2")]},
    {name: "Them"});
  const g = J.openPrompt(unwrap(H.runOps(g0, RETRIEVE, "Up Sticks and Run")));
  const offered = g.prompt ? g.prompt.cards.map(c => c.uid) : [];
  assert.ok(!offered.includes("d2"), "a dagger that cannot be equipped is offered for {r}");
  assert.equal(G.handsUsed(g.sides[0].gear), 2, "the gear moved");
  assert.ok(g.sides[0].grave.some(c => c.uid === "d2"), "the dagger left the graveyard");
});

/* ---- TRANSCEND (CR 8.5.48) -------------------------------------------- */

test("transcend: the card goes to its owner's hand back-face up, and its controller has transcended (CR 8.5.48, 8.5.48a)", {skip}, () => {
  assert.match(crText("8.5.48"), /put into its owner's hand with its back-face active/);
  assert.match(crText("8.5.48a"), /considered to have transcended/);
  const drop = mk("A Drop in the Ocean", 3, "drop1");
  const g0 = H.state({name: "Mystic", hand: [drop], pitch: [], res: 3}, {name: "Them"}, {turn: 4});
  g0.sides[0].hist = {...g0.sides[0].hist, blue: 1};      /* another blue card played this turn */
  const g = unwrap(H.execute(g0, drop, "hand", 0));
  const sd = g.sides[0];
  const chi = (sd.hand || []).find(c => c.uid === "drop1");
  assert.ok(chi, "the card is not back in its owner's hand");
  assert.equal(chi.name, "Inner Chi", "its back face is not the active one");
  assert.ok(!(sd.grave || []).some(c => c.uid === "drop1"), "it was filed into the graveyard as well");
  assert.equal(sd.hist.trans, 1, "8.5.48a: the seat has not transcended (Second Tenet of Chi: Wind asks this)");
});
