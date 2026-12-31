/* ============================================================
   CHAPTER 8 OF THE CR, PART 1 (sections 0 to 2: what a keyword is, the
   type keywords, the subtype keywords), ASKED OF THE ENGINE (P5g1).

   The keyword kinds (types.js's type and subtype tables, parser.js's
   keyword readers), the types with no play (types.js `NO_PLAY`), where a
   resolving card goes (types.js `destination`), the hero and the loadout
   (game.js `parseDeck`, build.js, judge.js `newMatch`), the weapon zones'
   hands (game.js `slotOf`, build.js `applyPick`), the attack that opens
   the chain (priority.js `declareAttack`) and the ally (game.js
   `damageAlly` / `resetAllyLife`, judge.js's defend and reaction gates).
   The Demi-Hero, the arrow's bow and the quiver's zone are in
   tools/approx.js. Each test names the rules it drives; the engine names
   them at the site that does it.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const J = require("../engine/judge.js");
const B = require("../engine/build.js");
const C = require("../engine/cards.js");
const G = require("../engine/game.js");
const P = require("../engine/priority.js");
const PR = require("../engine/parser.js");
const TY = require("../engine/types.js");
const RNG = require("../engine/rng.js");
const H = require("./helpers/judged.js");
const { loadData } = require("./helpers/extract");

const CACHE = require("./helpers/extract").cardDbPath();
const skip = !fs.existsSync(CACHE) && "no cached card database";
const CR = require("../data/cr.js");
const crText = n => CR.rows.find(r => r.r === n).t;
const W = loadData();
let _db = null;
const DB = () => _db || (_db = C.buildMaps(
  require("./helpers/extract").readCards(CACHE).filter(c => c && c.name).map(C.mapDbCard)));
const heroBy = re => W.HEROES.find(h => re.test(h.n));
const pc = n => H.card(n, 1) || H.card(n, 2) || H.card(n, 3);

function match(o){
  o = o || {};
  const h0 = o.h0 || heroBy(/kayo/i), h1 = o.h1 || heroBy(/dorinthea/i);
  const ctr = {n: 0};
  let rng = RNG.make(o.seed || "cr8a");
  const b0 = B.buildSideDefault(h0, G.parseDeck(W.DECKS[h0.k]), DB(), rng, ctr); rng = b0.rng;
  const b1 = B.buildSideDefault(h1, G.parseDeck(W.DECKS[h1.k]), DB(), rng, ctr); rng = b1.rng;
  return J.newMatch({builds: [b0.b, b1.b], names: [h0.n, h1.n], heroKeys: [h0.k, h1.k], rng, first: 0, tokSeq: ctr.n});
}
function withAlly(seedName){
  let g = match({seed: seedName, h1: heroBy(/gravy/i)});
  const def = P.other(g.turnPlayer);
  const ally = g.sides[def].deck.find(c => TY.isAllyCard(c) && (c.life || 0) >= 2);
  assert.ok(ally, "no multi-life ally in this precon");
  g = J.put(g, def, s => ({...s, board: [{card: ally, kind: "ally", spent: false, uid: ally.uid, life: ally.life}],
    deck: s.deck.filter(c => c.uid !== ally.uid)}));
  const seat = g.turnPlayer;
  const atk = g.sides[seat].hand.find(c => PR.isAttack(c)) || g.sides[seat].deck.find(c => PR.isAttack(c));
  g = J.put(g, seat, s => ({...s, res: 9, hand: [atk, ...s.hand.filter(c => c.uid !== atk.uid)],
    deck: s.deck.filter(c => c.uid !== atk.uid)}));
  return {g, ally, atk, seat, def};
}

test("a keyword is a reserved word; the type box's words are type and subtype keywords, read off the structured array; Trap adds no rule (CR 8.0.1, 8.0.2, 8.0.3, 8.2.7)", {skip}, () => {
  H.db();
  assert.match(crText("8.0.2"), /type keyword is a keyword used by a card's text box to describe the type/);
  const den = pc("Den of the Spider");
  const t = TY.cardType(den);
  assert.ok(t.types.includes("Defense Reaction"), "the type keyword was not read: " + JSON.stringify(t));
  assert.ok(t.subtypes.includes("Trap"), "the subtype keyword was not read: " + JSON.stringify(t));
  for(const k of ["Action", "Instant", "Attack Reaction", "Defense Reaction", "Equipment", "Weapon", "Block", "Demi-Hero",
                  "Hero", "Token", "Resource"])
    assert.ok(TY.CARD_TYPES.includes(k), "the type keyword " + k + " is missing from the table");
  for(const k of ["Attack", "Arrow", "Aura", "Item", "Ally", "Figment"])
    assert.ok(TY.SUBTYPES.includes(k), "the subtype keyword " + k + " is missing from the table");
  /* CR 8.2.7 prints Trap with no rule: the same card without it plays in the same windows */
  const bare = Object.assign({}, den, {ty: den.ty.filter(x => x !== "Trap"), tt: den.tt.replace(/\s*-\s*Trap$/, "")});
  assert.deepEqual(TY.playWindows(bare), TY.playWindows(den), "the Trap subtype changed where the card may be played");
  assert.equal(TY.isPlayable(bare), TY.isPlayable(den));
});

test("an ability keyword stands for its rules text, a label keyword gates its ability, an effect keyword and a token keyword are read as their effect (CR 8.0.4, 8.0.5, 8.0.6, 8.0.7)", {skip}, () => {
  H.db();
  const card = (n, tx, kw) => ({name: "Probe cr8a " + n, pitch: 1, power: 3, def: 3, cost: 0, tt: "Generic Action - Attack",
    ty: ["Generic", "Action", "Attack"], tx, kw: kw || []});
  assert.ok(PR.hasKw(card("ga", "Go again", ["Go again"]), "go again"), "an ability keyword was not read");
  assert.ok(!PR.hasKw(card("nga", "", []), "go again"), "a card with no keyword read as having one");
  /* the label: "Crush - [ABILITY]" (CR 8.0.5's format) is lifted to its own gated field, not run on play */
  const crush = PR.fxParse(pc("Boulder Drop"));
  assert.ok(crush.crush && crush.crush.n === 4 && crush.crush.ops.length, "the label keyword's ability was not gated: " + JSON.stringify(crush.crush));
  assert.match(crText("8.0.5"), /\[KEYWORD\] - \[ABILITY\]/);
  /* effect keywords: draw is a draw op; a token keyword names the token it makes */
  assert.deepEqual(PR.fxParse(card("draw", "Draw a card.")).ops, [["draw", 1]]);
  assert.deepEqual(PR.fxParse(card("tok", "Create a Quicken token.")).ops, [["token", "quicken", 1, "self"]]);
});

test("an attack reaction is a reaction: it is played in the reaction step and resolves to the graveyard, cleared (CR 8.1.2b, 8.1.2c)", {skip}, () => {
  H.db();
  const ar = require("../data/pool.js").find(c => (c.types || []).includes("Attack Reaction"));
  const c = pc(ar.name);
  assert.ok(TY.isAR(c));
  assert.deepEqual(TY.playWindows(c), ["attack-reaction"], "an attack reaction plays outside the reaction step");
  assert.equal(TY.destination(c), "grave", "a resolved attack reaction was not cleared to the graveyard");
});

test("equipment and weapons are arena-cards, equipped from the card-pool at the start; an equipment permanent may defend (CR 8.1.4, 8.1.4a, 8.1.4b, 8.1.9, 8.1.9a)", {skip}, () => {
  const g = match({seed: "cr8a-gear"});
  for(const s of g.sides){
    assert.ok(s.gear.some(x => TY.hasType(x, "Equipment")), "no equipment equipped at the start");
    assert.ok(s.gear.some(x => TY.isWeaponType(x)), "no weapon equipped at the start");
    assert.ok(!s.deck.concat(s.hand).some(x => TY.hasType(x, "Equipment") || TY.isWeaponType(x)), "an arena-card was dealt into the deck or hand");
  }
  assert.equal(TY.noPlayReason(g.sides[0].gear.find(x => TY.hasType(x, "Equipment"))), "equipment is worn, not played");
  /* a hero-target attack: the equipment piece may be declared */
  const {g: g0, atk, seat, def} = withAlly("cr8a-defend");
  let n = H.answerAll(H.drain(J.reduce(g0, {t: "play", uid: atk.uid, from: "hand", target: "hero"}, seat).state));
  n = J.reduce(n, {t: "pass"}, n.priority).state;
  n = J.reduce(n, {t: "pass"}, n.priority).state;
  assert.equal(n.step, "defend");
  const gr = n.sides[def].gear.find(x => TY.hasType(x, "Equipment") && G.gearDef(x) > 0);
  assert.ok(gr, "fixture: no defending equipment");
  assert.equal(J.legal(n, {t: "defend", uid: gr.uid}, def), null, "an equipment permanent could not be declared as a defender");
});

test("the hero is a hero-card, apart from the card-pool, and starts the game in the hero zone (CR 8.1.5, 8.1.5a, 8.1.5b)", {skip}, () => {
  const h = heroBy(/kayo/i);
  const d = G.parseDeck(W.DECKS[h.k]);
  assert.ok(d.hero, "the deck list's hero was not read apart");
  assert.ok(!d.deck.concat(d.gear).some(e => e.name === d.hero.name), "the hero was counted in the card-pool");
  const g = match({seed: "cr8a-hero"});
  assert.equal(g.sides[0].hero, g.builds[0].HZOOM.name, "the hero zone does not hold the hero");
  assert.ok(!g.sides[0].deck.some(c => TY.hasType(c, "Hero")), "a hero card is in the deck");
});

test("a resource card and a block card are deck-cards that cannot be played; a token exists only in the arena (CR 8.1.7, 8.1.7a, 8.1.8, 8.1.8a, 8.1.12, 8.1.12a)", {skip}, () => {
  H.db();
  const chi = pc("Inner Chi"), blk = pc("Crash and Bash"), ash = pc("Ash");
  assert.equal(TY.isPlayable(chi), false, "a resource card could be played");
  assert.match(TY.noPlayReason(chi), /can only be pitched/);
  assert.equal(TY.isPlayable(blk), false, "a block card could be played");
  assert.match(TY.noPlayReason(blk), /pitched or declared as a defender/);
  assert.ok(G.parseDeck(W.DECKS.kayo || Object.values(W.DECKS)[0]).deck.length, "fixture: a deck reads");
  assert.ok(TY.hasType(ash, "Token"));
  assert.equal(PR.ceasesToExist(ash, "grave"), true, "a token that left the arena still exists");
  assert.equal(PR.ceasesToExist(ash, "hand"), true, "a token went to a hand");
  assert.equal(PR.ceasesToExist(ash, "board"), false, "a token in the arena ceased to exist");
});

test("(1H) takes one empty weapon zone, (2H) takes two and occupies one; one off-hand, one quiver (CR 8.2.1a, 8.2.1b, 8.2.2a, 8.2.2b, 8.2.2c, 8.2.10a, 8.2.10b, 8.2.15b)", () => {
  const piece = (i, tt) => ({i, c: {name: "P" + i, tt}, s: G.slotOf({tt})});
  const list = [piece(0, "Weapon - Claw (1H)"), piece(1, "Weapon - Claw (1H)"), piece(2, "Weapon - Dagger (1H)"),
    piece(3, "Weapon - Bow (2H)"), piece(4, "Equipment - Off-Hand"), piece(5, "Equipment - Off-Hand"), piece(6, "Equipment - Quiver")];
  assert.equal(list[0].s.h, 1, "a one-hander did not take one hand");
  assert.equal(list[3].s.h, 2, "a two-hander did not take two hands");
  assert.equal(list[3].s.z, "2h", "a two-hander is one piece in one zone");
  let sel = B.applyPick(list, B.applyPick(list, [], 0), 1);
  assert.deepEqual(sel, [0, 1]);
  sel = B.applyPick(list, sel, 2);
  assert.equal(sel.length, 2, "a third one-hander was equipped with no empty weapon zone");
  sel = B.applyPick(list, sel, 3);
  assert.deepEqual(sel, [3], "a two-hander shared its two weapon zones");
  sel = B.applyPick(list, [0], 4);
  assert.deepEqual(sel, [0, 4], "a one-hander and an off-hand fill the two weapon zones");
  sel = B.applyPick(list, sel, 5);
  assert.equal(sel.filter(x => list[x].s.z === "off").length, 1, "two off-hands were equipped");
  assert.deepEqual(B.applyPick(list, [4], 5), [5], "two off-hands were equipped with both weapon zones free");
  sel = B.applyPick(list, B.applyPick(list, [3], 6), 6);
  assert.deepEqual(B.applyPick(list, [3, 6], 6), [3], "the quiver toggles off");
  assert.equal(B.applyPick(list, [3, 6], 6).filter(x => list[x].s.z === "qvr").length, 0);
});

test("an attack is an attack on the stack and on the chain; playing one opens the chain (CR 8.2.3a, 8.2.3b)", {skip}, () => {
  let g = match({seed: "cr8a-atk"});
  const seat = g.turnPlayer;
  assert.equal(g.chainOpen || false, false, "fixture: the chain is already open");
  const atk = g.sides[seat].hand.find(c => PR.isAttack(c)) || g.sides[seat].deck.find(c => PR.isAttack(c));
  g = J.put(g, seat, s => ({...s, res: 9, hand: [atk, ...s.hand.filter(c => c.uid !== atk.uid)], deck: s.deck.filter(c => c.uid !== atk.uid)}));
  assert.equal(TY.destination(atk), "chain");
  const n = H.drain(J.reduce(g, {t: "play", uid: atk.uid, from: "hand"}, seat).state);
  assert.equal(n.chainOpen, true, "playing an attack did not open the combat chain");
  assert.ok(n.pend && n.pend.card && n.pend.card.uid === atk.uid, "the attack is not the attacking card");
});

test("an aura and an item enter the arena as permanents; a defending one is not a permanent (CR 8.2.4a, 8.2.4b, 8.2.5a, 8.2.5b)", {skip}, () => {
  H.db();
  const pool = require("../data/pool.js");
  const aura = pc(pool.find(c => (c.types || []).includes("Aura") && !(c.types || []).includes("Token") && !(c.types || []).includes("Attack")).name);
  const item = pc(pool.find(c => (c.types || []).includes("Item") && !(c.types || []).includes("Token")).name);
  for(const [c, k] of [[aura, "aura"], [item, "item"]]){
    assert.equal(TY.destination(c), "arena", c.name + " resolved somewhere other than the arena");
    assert.equal(PR.fxParse(c).perm, k);
  }
  assert.equal(PR.ceasesToExist(aura, "grave"), false, "a defending aura card would vanish instead of going to the graveyard");
});

test("an ally: dealt damage, its hero is not; ceasing to exist, it died; its life resets in the end phase (CR 8.2.8a, 8.2.8b, 8.2.8e)", {skip}, () => {
  const {g, ally, def} = withAlly("cr8a-ally");
  const hp = g.sides[def].hp;
  let n = G.damageAlly(g, def, ally.uid, 1).game;
  assert.equal(n.sides[def].hp, hp, "damage to the ally was dealt to its hero");
  assert.equal(G.allyLife(n.sides[def].board[0]), ally.life - 1);
  n = G.resetAllyLife(n, def);
  assert.equal(G.allyLife(n.sides[def].board[0]), ally.life, "the ally's life did not reset to its base life");
  const k = G.damageAlly(n, def, ally.uid, ally.life + 3);
  assert.equal(k.game.sides[def].board.length, 0, "the dead ally is still in the arena");
  assert.ok(k.game.sides[def].grave.some(c => c.uid === ally.uid), "the ally that ceased to exist did not die to the graveyard");
  assert.equal(k.game.sides[def].hp, hp, "the ally's overkill reached its hero");
});

test("an attacking ally's controller is the attacking hero; an attack on an ally admits no defender and no defense reaction (CR 8.2.8c, 8.2.8d)", {skip}, () => {
  H.db();
  const swab = H.card("Swabbie", 2);
  let g0 = H.state({res: 9, ap: 1, board: [{card: swab, kind: "ally", uid: swab.uid, spent: false, life: swab.life}],
    name: "Gravy", deck: [{uid: "d1", name: "F"}], ap: 3}, {}, {turn: 3, actor: 0});
  g0.builds = [{}, {}];
  g0 = {...g0, phase: "action", step: "layer", priority: 0, passed: [], turn: 4, turnPlayer: 0};
  const r = J.reduce(g0, {t: "activate", uid: swab.uid}, 0);
  assert.equal(r.error, null, "fixture: " + r.error);
  assert.equal(r.state.attacker, 0, "the ally's controller is not the attacking hero");

  const {g, ally, atk, seat, def} = withAlly("cr8a-ally-target");
  let n = H.answerAll(H.drain(J.reduce(g, {t: "play", uid: atk.uid, from: "hand", target: ally.uid}, seat).state));
  for(let i = 0; i < 6 && n.step !== "defend"; i++) n = J.reduce(n, {t: "pass"}, n.priority).state;
  assert.equal(n.step, "defend");
  const gr = n.sides[def].gear.find(x => G.gearDef(x) > 0);
  assert.match(String(J.legal(n, {t: "defend", uid: gr.uid}, def)), /cannot be blocked/);
  for(let i = 0; i < 6 && n.step !== "reaction"; i++) n = J.reduce(n, {t: "pass"}, n.priority).state;
  assert.equal(n.step, "reaction", "fixture: no reaction step");
  const dr = pc(require("../data/pool.js").find(c => (c.types || []).includes("Defense Reaction") && !(c.types || []).includes("Action")).name);
  const drc = Object.assign({}, dr, {uid: "cr8a-dr"});
  n = J.put(n, def, s => ({...s, hand: [drc, ...s.hand], res: 9}));
  n = {...n, priority: def};
  assert.ok(J.legal(n, {t: "play", uid: drc.uid, from: "hand"}, def), "a defense reaction was played for an attack on an ally");
});
