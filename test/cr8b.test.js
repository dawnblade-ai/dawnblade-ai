/* ============================================================
   CHAPTER 8 OF THE CR, PART 2 (sections 3 and 4: the ability keywords and
   the label keywords), ASKED OF THE ENGINE (P5g2).

   Most of these keywords have had a drill since the day they were built
   (game.test.js's wear, arcane.test.js, ward.test.js, heave.test.js,
   crank.test.js, cloaked.test.js, piercing.test.js, split.test.js,
   keywordgate.test.js, crush.test.js, prefix.test.js, hitnext.test.js);
   those drills now name the rule they drive. This file asks the rest:
   the deck-building keywords against every precon list, go again's
   timing and its one-only rule, the attack-proxy's target, boost with an
   empty deck, a destroyed Spellvoid, overpower's cap, stealth's nothing,
   watery grave's face-down filing and suspense's clock. Mirage and Scrap
   appear only in card names (tools/approx.js `keywords-only-in-a-name`);
   meld's cost rules are `meld-at-zero`. The engine names each rule at the
   site that does it.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const J = require("../engine/judge.js");
const B = require("../engine/build.js");
const C = require("../engine/cards.js");
const G = require("../engine/game.js");
const E = require("../engine/effects.js");
const PR = require("../engine/parser.js");
const RNG = require("../engine/rng.js");
const H = require("./helpers/judged.js");
const { loadData } = require("./helpers/extract");

const CACHE = require("./helpers/extract").cardDbPath();
const skip = !fs.existsSync(CACHE) && "no cached card database";
const CR = require("../data/cr.js");
const crText = n => CR.rows.find(r => r.r === n).t;
const POOL = require("../data/pool.js");
const W = loadData();
let _db = null;
const DB = () => _db || (_db = C.buildMaps(
  require("./helpers/extract").readCards(CACHE).filter(c => c && c.name).map(C.mapDbCard)));
const kwOf = nm => new Set(POOL.filter(c => c.name === nm).flatMap(c => c.card_keywords || []).map(k => String(k).toLowerCase()));
const mk = (n, p, u) => Object.assign({}, H.card(n, p), {uid: u});

test("every precon list obeys the deck-building keywords: one of a Legendary, its own hero's specializations, no ephemeral card; an Unlimited card is dealt in full (CR 8.3.6, 8.3.7, 8.3.21, 8.3.21a, 8.3.40)", {skip}, () => {
  assert.match(crText("8.3.6"), /only have 1 of this in your constructed deck/);
  let legendary = 0, special = 0;
  for(const [k, list] of Object.entries(W.DECKS)){
    const d = G.parseDeck(list);
    const copies = {};
    for(const e of d.deck) copies[e.name] = (copies[e.name] || 0) + (e.q || 1);
    for(const [nm, q] of Object.entries(copies)){
      const kw = kwOf(nm);
      if(kw.has("legendary")){ legendary++; assert.equal(q, 1, k + " holds " + q + " of the Legendary " + nm); }
      assert.ok(!kw.has("ephemeral"), k + " starts the game with the ephemeral " + nm);
      for(const s of kw) if(/ specialization$/.test(s)){
        special++;
        const who = s.replace(/ specialization$/, "");
        assert.ok(d.hero.name.toLowerCase().startsWith(who), k + " holds " + nm + ", " + s + ", for " + d.hero.name);
      }
    }
    for(const e of d.gear) assert.ok(!kwOf(e.name).has("ephemeral"), k + " equips the ephemeral " + e.name);
  }
  assert.ok(legendary > 0 && special > 0, "fixture: no Legendary or specialization in any list");
  /* Unlimited: Figment of Hope, four in Prism's list, all four dealt */
  const h = W.HEROES.find(x => x.k === "prism");
  const listed = G.parseDeck(W.DECKS.prism).deck.filter(e => e.name === "Figment of Hope").reduce((a, e) => a + (e.q || 1), 0);
  assert.ok(listed > 2, "fixture: Prism's list no longer holds more than two Figments");
  const b = B.buildSideDefault(h, G.parseDeck(W.DECKS.prism), DB(), RNG.make("cr8b-unl"), {n: 0}).b;
  const all = [].concat(b.deck || [], b.hand || [], b.arsenal || []);
  assert.equal(all.filter(c => c.name === "Figment of Hope").length, listed, "an Unlimited card was capped");
});

test("go again on a non-attack gains its point after the card's own effects; a second grant adds nothing (CR 8.3.5, 8.3.5a, 8.3.5c)", {skip}, () => {
  H.db();
  const sharpen = mk("Sharpen Steel", 1, "ss");
  let g = H.state({ap: 1, res: 3, hand: [sharpen]}, {}, {turn: 3});
  g = H.execute(g, sharpen, "hand", 0, {});
  assert.equal(g.sides[0].ap, 1, "go again on a non-attack did not give the spent point back");
  assert.ok(g.sides[0].grave.some(c => c.uid === "ss"), "the card did not resolve");

  /* an attack with printed go again, granted it again: still one point */
  const fry = mk("Fry", 1, "fry");
  let a = H.state({ap: 1, res: 3, hand: [fry]}, {hp: 20}, {turn: 3});
  a = H.execute(a, fry, "hand", 0, {});
  assert.equal(a.pend && a.pend.ga, true, "fixture: Fry's go again was not read");
  a = {...a, _gaGrant: "Probe grant"};
  const done = H.fx(a, (f, n) => f.resolveStack(n));
  assert.equal(done.sides[0].ap, 1, "a second go again gave a second action point");
});

test("an attack-proxy needs a legal attackable target: a weapon swing at a target that is not there is refused (CR 8.3.1, 8.3.1c)", {skip}, () => {
  H.db();
  const blade = mk("Dawnblade", 0, "wpn");
  let g = H.state({res: 9, ap: 1, gear: [blade], name: "Dorinthea", deck: [{uid: "d1", name: "F"}]}, {deck: [{uid: "e1", name: "F"}]}, {turn: 3, actor: 0});
  g = {...g, phase: "action", step: "layer", priority: 0, passed: [], turn: 4, turnPlayer: 0};
  assert.equal(J.legal(g, {t: "activate", uid: "wpn"}, 0), null, "fixture: the swing itself is refused");
  assert.ok(J.legal(g, {t: "activate", uid: "wpn", target: "no-such-ally"}, 0), "a swing at a target that does not exist was allowed");
});

test("boost: a boost play with an empty deck pays nothing and is not a boost (CR 8.3.9, 8.3.9a, 8.3.9b)", {skip}, () => {
  H.db();
  const bb = POOL.find(c => (c.card_keywords || []).includes("Boost") && (c.types || []).includes("Attack") && c.cost <= 2);
  const card = mk(bb.name, bb.pitch, "bst");
  const run = deck => {
    let g = H.state({ap: 1, res: 9, hand: [card], deck, name: "Dash"}, {hp: 20}, {turn: 3});
    g = {...g, _doBoost: true};
    return H.execute(g, card, "hand", 0, {});
  };
  const full = run([{uid: "top", name: "Probe top", pitch: 1}]);
  assert.ok(full.sides[0].banish.some(c => c.uid === "top"), "fixture: the boost did not banish the top card");
  const empty = run([]);
  assert.equal(empty.sides[0].banish.length, 0, "an empty deck paid a boost");
  assert.equal((empty.sides[0].hist.boost || 0), 0, "a play with nothing to banish counted as boosted");
});

test("a destroyed Spellvoid piece cannot be destroyed, so it is not offered; a live one is (CR 8.3.15, 8.3.15a)", {skip}, () => {
  H.db();
  const halo = mk("Halo of Illumination", 0, "halo");
  assert.ok(PR.arcaneSoaks({gear: [halo]}).some(o => o.kind === "spellvoid"), "fixture: the live Spellvoid is not offered");
  assert.deepEqual(PR.arcaneSoaks({gear: [{...halo, destroyed: true}]}), [], "a destroyed Spellvoid was offered");
});

test("overpower: one action card defends it, a Block card is not counted, and the cap asks only the card being added (CR 8.3.22, 8.3.22a, 8.3.22b)", {skip}, () => {
  H.db();
  const atk = mk("Fry", 1, "atk");
  const pend = {card: atk, defCap: {n: 1, count: "action"}};
  const act1 = mk("Fry", 2, "a1"), act2 = mk("Fry", 3, "a2");
  const blk = mk("Crash and Bash", 0, "blk");
  assert.equal(PR.defCapWhy(pend, [], act1, false), null, "the first action card was refused");
  assert.match(String(PR.defCapWhy(pend, [{card: act1}], act2, false)), /can't be defended by more than/);
  assert.equal(PR.defCapWhy(pend, [{card: act1}], blk, false), null, "a Block card counted as an action card");
  /* 8.3.22b: two action cards already defend; the attack gains overpower. Each declared card stays (nothing asks them
     again), and only a third is refused. */
  const declared = [{card: act1}, {card: act2}];
  assert.match(String(PR.defCapWhy(pend, declared, mk("Fry", 1, "a3"), false)), /can't be defended/);
  assert.equal(declared.length, 2);
});

test("stealth means nothing: the same attack without it parses to the same effects (CR 8.3.24)", {skip}, () => {
  H.db();
  const inf = H.card("Infect", 1);
  assert.ok(PR.printedKw(inf, "stealth"), "fixture: Infect no longer prints stealth");
  const bare = {...inf, name: "Probe cr8b infect", kw: (inf.kw || []).filter(k => !/stealth/i.test(k)),
    tx: String(inf.tx || "").replace(/^\**Stealth\**\s*/i, "")};
  PR.fxReset();
  const a = PR.fxParse(inf), b = PR.fxParse(bare);
  /* the stealth line files a bookkeeping noop and nothing else */
  const real = f => (f.ops || []).filter(o => o[0] !== "noop");
  assert.deepEqual(real(a), real(b), "stealth added an effect");
  assert.deepEqual([a.onHitHero, a.onHit, a.ga], [b.onHitHero, b.onHit, b.ga], "stealth changed what the attack does");
  assert.equal(PR.classifyClause("Stealth").status, "noop");
});

test("watery grave: an ally that dies goes into the graveyard face-down (CR 8.3.41)", {skip}, () => {
  H.db();
  const bar = mk("Barnacle", 2, "bar");
  const g = H.state({}, {board: [{card: bar, kind: "ally", uid: "bar", spent: false, life: bar.life}]});
  const out = G.damageAlly(g, 1, "bar", 9).game;
  const dead = out.sides[1].grave.find(c => c.uid === "bar");
  assert.ok(dead, "the ally did not reach the graveyard");
  assert.equal(dead._fd, true, "the watery grave ally was filed face-up");
});

test("suspense: it enters with two counters, loses one at the start of its controller's turn, and is destroyed with none (CR 8.3.42)", {skip}, () => {
  H.db();
  const ag = mk("Act of Glory", 1, "ag");
  let g = H.state({ap: 1, res: 9, hand: [ag]}, {}, {turn: 3});
  g = H.execute(g, ag, "hand", 0, {});
  const on = g.sides[0].board.find(b => b.uid === "ag");
  assert.ok(on, "fixture: Act of Glory did not enter the arena");
  assert.equal(on.susp, 2, "it did not enter with two suspense counters");
  const t1 = E.tickSuspense(g, 0);
  const g1 = t1.game || t1;
  assert.equal(g1.sides[0].board.find(b => b.uid === "ag").susp, 1, "the start of the turn removed no counter");
  const t2 = E.tickSuspense(g1, 0);
  const g2 = t2.game || t2;
  assert.equal(g2.sides[0].board.some(b => b.uid === "ag"), false, "with no counters it stayed in the arena");
});

test("High Tide: two blue cards in the pitch zone turn the ability on, one does not (CR 8.4.18)", {skip}, () => {
  H.db();
  const run = blues => {
    const sl = mk("Swiftwater Sloop", 1, "sl");
    const pitch = Array.from({length: blues}, (_, i) => ({uid: "b" + i, name: "Probe blue " + i, pitch: 3}));
    const g = H.state({ap: 1, res: 9, hand: [sl], pitch}, {hp: 20}, {turn: 3});
    return H.execute(g, sl, "hand", 0, {});
  };
  assert.equal(!!(run(2).pend || {}).ga, true, "two blue cards did not turn High Tide on");
  assert.equal(!!(run(1).pend || {}).ga, false, "one blue card turned High Tide on");
});
