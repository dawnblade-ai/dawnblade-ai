/* THE SIDEBOARD ON play.html (v7.32; tester report J7, "Seems like we may have lost the ability to side board"). play.html dealt the
   person the default board at every table. Now: `build.boardFor` makes any saved / sent board legal for a deck (the slot rules, the
   printed copies, the 40-card floor); `session.deal` wears `pick.board`; `openLocal` reads the board this phone saved for the hero
   (the classic board's key) unless the table is the Daily; the replay recipe carries the board; ui/loadout.js's model and
   transitions are the screen. Asserts on boards, deck sizes and gear only. */
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const fs = require("fs");
const W = require("./helpers/extract").loadData();
const ROOT = path.join(__dirname, "..");
const env = { ...W, DAWN_POOL: require("../data/pool.js") };
Object.entries({ DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnView: "view", DawnPriority: "priority", DawnEffects: "effects", DawnParser: "parser", DawnLocal: "local", DawnRNG: "rng" })
  .forEach(([k, f]) => { env[k] = require(path.join(ROOT, "engine", f + ".js")); });
const S = require("../ui/session.js"), R = require("../tools/reports.js");
const LO = require("../ui/loadout.js");
const B = env.DawnBuild, G = env.DawnGame, C = env.DawnCards;
C.setCDN(env.CDN);
const DB = C.buildMaps(env.DAWN_POOL.filter(c => c && c.name).map(C.mapDbCard));
const of = k => { const h = env.HEROES.find(x => x.k === k), d = G.parseDeck(env.DECKS[k]);
  return { h, d, list: B.gearSlots(d.gear.map(e => C.resolveEntry(DB, e, (h.code || "").slice(0, 3) || null))) }; };
const total = d => d.deck.reduce((a, e) => a + e.q, 0);
const cutN = b => Object.values(b.cuts || {}).reduce((a, n) => a + n, 0);
/* a board is LEGAL when replaying its gear through the slot rules keeps every piece, no copy count is exceeded and the floor holds */
function legal(x, b){
  let sel = []; for(const i of b.gearIdx) sel = B.applyPick(x.list, sel, i);
  if(sel.length !== b.gearIdx.length || new Set(b.gearIdx).size !== b.gearIdx.length) return "gear " + JSON.stringify(b.gearIdx) + " replays to " + JSON.stringify(sel);
  for(const [k, n] of Object.entries(b.cuts)) if(!x.d.deck[+k] || n < 1 || n > x.d.deck[+k].q) return "cut " + k + "=" + n;
  if(total(x.d) - cutN(b) < B.DECK_FLOOR) return "below the floor";
  return null;
}

test("boardFor(null) is the default board, so a phone with nothing saved deals exactly what it dealt before", () => {
  for(const h of env.HEROES){
    const x = of(h.k), b = B.boardFor(x.h, x.d, DB, null);
    assert.deepStrictEqual(b.gearIdx, B.defaultBoard(x.h, x.d, DB).gearIdx, h.k);
    assert.deepStrictEqual(b.cuts, {}, h.k);
  }
});

test("any board becomes a legal one, and a legal one is left as it is (fuzzed, every hero)", () => {
  let rng = env.DawnRNG.make("loadout-fuzz");
  const r = n => { const o = env.DawnRNG.next(rng); rng = o.rng; return Math.floor(o.v * n); };
  let changed = 0;
  for(const h of env.HEROES){
    const x = of(h.k);
    for(let t = 0; t < 40; t++){
      const raw = { gearIdx: Array.from({ length: r(9) }, () => r(x.d.gear.length + 3) - 1).concat(t % 7 ? [] : ["x", null, 2.5]),
                    cuts: Object.fromEntries(Array.from({ length: r(8) }, () => [String(r(x.d.deck.length + 2)), r(4)]).concat(t % 5 ? [] : [["x", 2], ["-1", 1]])) };
      const b = B.boardFor(x.h, x.d, DB, raw);
      assert.strictEqual(legal(x, b), null, h.k + " " + JSON.stringify(raw) + " -> " + JSON.stringify(b));
      assert.deepStrictEqual(B.boardFor(x.h, x.d, DB, b), b, h.k + ": made legal, it replays to itself");
      if(JSON.stringify(b) !== JSON.stringify(raw)) changed++;
    }
  }
  assert.ok(changed > 100, "the fuzz offered illegal boards (" + changed + " were changed)");
});

test("the slot rules hold: a quiver needs the bow, a second head piece replaces the first, the floor stops a cut", () => {
  const az = of("azalea"), bow = az.list.find(g => g.s.z === "2h"), q = az.list.find(g => g.s.z === "qvr");
  assert.ok(bow && q, "the fixture: Azalea has a bow and a quiver");
  assert.deepStrictEqual(B.boardFor(az.h, az.d, DB, { gearIdx: [q.i], cuts: {} }).gearIdx, [], "a quiver alone is refused");
  assert.deepStrictEqual(B.boardFor(az.h, az.d, DB, { gearIdx: [bow.i, q.i], cuts: {} }).gearIdx, [bow.i, q.i], "under the bow it is worn");
  /* the lobby SORTS a sent board's indices (engine/lobby.js): the quiver may come first, and must survive */
  assert.ok(q.i < bow.i, "the fixture: Azalea's quiver is listed before her bow");
  assert.deepStrictEqual(B.boardFor(az.h, az.d, DB, { gearIdx: [q.i, bow.i], cuts: {} }).gearIdx, [bow.i, q.i], "a quiver listed first is still worn");
  const ky = of("kayo"), heads = ky.list.filter(g => g.s.z === "head");
  assert.ok(heads.length >= 2, "the fixture: two head pieces");
  assert.deepStrictEqual(B.boardFor(ky.h, ky.d, DB, { gearIdx: [heads[0].i, heads[1].i], cuts: {} }).gearIdx, [heads[1].i], "the second head replaces the first");
  const all = Object.fromEntries(ky.d.deck.map((e, i) => [String(i), e.q]));
  const b = B.boardFor(ky.h, ky.d, DB, { gearIdx: [], cuts: all });
  assert.strictEqual(total(ky.d) - cutN(b), 40, "cutting everything stops at 40");
});

test("the deal wears the player's board; the other seat's cards are untouched", () => {
  const x = of("kayo");
  const board = { gearIdx: [x.list.find(g => g.s.z === "head").i], cuts: { "0": 1, "1": 1, "2": 1, "3": 1, "4": 1, "5": 1, "6": 1 } };
  const want = B.boardFor(x.h, x.d, DB, board);
  const a = S.deal({ hero: "kayo", foe: "viserai", seed: "9", first: 0 }, env), b = S.deal({ hero: "kayo", foe: "viserai", seed: "9", first: 0, board }, env);
  const size = st => st.sides[0].deck.length + st.sides[0].hand.length + (st.sides[0].grave || []).length;
  assert.strictEqual(size(b.state), total(x.d) - cutN(want), "seat 0 holds the cut deck");
  assert.strictEqual(size(b.state), 40);
  assert.strictEqual(size(a.state), total(x.d), "without a board, the whole precon");
  assert.strictEqual(b.state.sides[0].gear.length, want.gearIdx.length, "seat 0 wears what the board picks");
  assert.deepStrictEqual(b.board, want, "the deal says which board it wore");
  const names = st => st.sides[1].deck.concat(st.sides[1].hand).map(c => c.name);
  assert.deepStrictEqual(names(b.state), names(a.state), "the AI seat's deck is dealt the same (its own stream)");
});

test("openLocal reads the board this phone saved for the hero; the Daily wears the default; the replay recipe carries it", () => {
  const mem = {}, store = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  const e2 = { ...env, localStorage: store, location: { search: "" } };
  const x = of("kayo"), board = { gearIdx: [], cuts: { "0": 2, "1": 2, "2": 2, "3": 1 } };
  S.pageStore(e2).set(S.LOADOUT_KEY("kayo"), board);
  assert.deepStrictEqual(S.savedBoard(e2, "kayo"), board, "saved under the classic board's key");
  assert.ok(mem["dawnblade.loadout.kayo"], "the key is dawnblade.loadout.<hero>");
  const s = S.openLocal({ query: { hero: "kayo", foe: "viserai", seed: "4", pace: "0" } }, e2);
  const rp = s.replay();
  assert.deepStrictEqual(rp.board, B.boardFor(x.h, x.d, DB, board), "the recipe carries the board worn");
  assert.strictEqual(s.state().sides[0].gear.length, 0, "no equipment, as saved");
  s.dispose && s.dispose();
  const dflt = S.openLocal({ query: { hero: "kayo", foe: "viserai", seed: "4", pace: "0", loadout: "default" } }, e2);
  assert.strictEqual(dflt.replay().wear, 2, "a new game says that it was dressed as v9.43 does (J305)");
  assert.strictEqual(dflt.replay().board, null, "loadout=default (a drive's door) wears the default board");
  assert.ok(dflt.state().sides[0].gear.length > 0);
  dflt.dispose && dflt.dispose();
  /* the recipe replays onto the same board (tools/reports.js) */
  const out = R.replay({ replay: { ...rp, actions: [] } });
  assert.ok(out.ok, out.reason);
  assert.strictEqual(out.state.sides[0].gear.length, 0, "the replay wears the recorded board");
  assert.strictEqual(out.state.sides[0].deck.length + out.state.sides[0].hand.length, total(x.d) - 7);
});

test("the screen's model and transitions (ui/loadout.js): wear, swap, cut to the floor, reset", () => {
  const m0 = LO.model("kayo", null, env);
  assert.ok(m0.isDefault, "nothing saved: the default board");
  assert.strictEqual(m0.size, m0.total);
  assert.strictEqual(m0.gear.filter(g => g.on).length, m0.worn);
  const off = m0.gear.find(g => g.on);
  const b1 = LO.toggleGear("kayo", null, off.i, env), m1 = LO.model("kayo", b1, env);
  assert.ok(!m1.gear.find(g => g.i === off.i).on, "a tap takes a worn piece off");
  assert.ok(!m1.isDefault);
  const heads = m0.gear.filter(g => g.z === "head"), other = heads.find(g => !g.on);
  const m2 = LO.model("kayo", LO.toggleGear("kayo", null, other.i, env), env);
  assert.deepStrictEqual(m2.gear.filter(g => g.z === "head" && g.on).map(g => g.i), [other.i], "wearing the other head swaps it in");
  /* cut the first row until it cycles back */
  let b = null; const r0 = m0.deck[0];
  for(let n = 1; n <= r0.q; n++){ b = LO.cutOne("kayo", b, r0.ei, env); assert.strictEqual(LO.model("kayo", b, env).deck.find(r => r.ei === r0.ei).cut, n); }
  b = LO.cutOne("kayo", b, r0.ei, env);
  assert.strictEqual(LO.model("kayo", b, env).deck.find(r => r.ei === r0.ei).cut, 0, "past the last copy, every copy comes back");
  /* to the floor: every row cut as far as it goes */
  b = null;
  for(const r of m0.deck) for(let n = 0; n < r.q; n++) b = LO.cutOne("kayo", b, r.ei, env);
  const mf = LO.model("kayo", b, env);
  assert.strictEqual(mf.size, 40, "the floor holds");
  assert.deepStrictEqual(LO.resetBoard("kayo", env), m0.board, "reset is the default board");
});

/* M8 (ALPHA §6): a board per matchup AND turn order (the select's three keys), the hero's board under them, the default under that;
   the Daily (J8's ruling) wears the player's own; the guide is a note per matchup */
test("M8: the deal wears the matchup's board for its turn order, else the hero's, else the default", () => {
  const mem = {}, store = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  const e2 = { ...env, localStorage: store, location: { search: "" } };
  const x = of("kayo"), st = S.pageStore(e2);
  const hero = { gearIdx: [], cuts: { "0": 1 } }, go1 = { gearIdx: [], cuts: { "0": 2, "1": 2 } }, go2 = { gearIdx: [], cuts: { "2": 1 } };
  const dealt = (first, foe) => { const s = S.openLocal({ query: { hero: "kayo", foe: foe || "viserai", seed: "4", pace: "0" }, first }, e2); const b = s.replay().board; s.dispose && s.dispose(); return b; };
  assert.strictEqual(dealt(0), null, "nothing saved: the default");
  st.set(S.LOADOUT_KEY("kayo"), hero);
  assert.deepStrictEqual(dealt(0), B.boardFor(x.h, x.d, DB, hero), "only the hero's: the hero's");
  st.set(S.MATCH_KEY("kayo", "viserai", 0), go1);
  st.set(S.MATCH_KEY("kayo", "viserai", 1), go2);
  assert.ok(mem["dawnblade.board.kayo.viserai.1st"] && mem["dawnblade.board.kayo.viserai.2nd"], "keys: board.<hero>.<foe>.<1st|2nd>");
  assert.deepStrictEqual(dealt(0), B.boardFor(x.h, x.d, DB, go1), "going first: the 1st board");
  assert.deepStrictEqual(dealt(1), B.boardFor(x.h, x.d, DB, go2), "going second: the 2nd board");
  assert.notDeepStrictEqual(dealt(0), dealt(1));
  const other = (env.HEROES.find(h => h.k !== "kayo" && h.k !== "viserai") || {}).k;
  assert.deepStrictEqual(dealt(0, other), B.boardFor(x.h, x.d, DB, hero), "another foe: the hero's board");
  assert.deepStrictEqual(S.savedBoard(e2, "kayo"), hero, "no matchup asked: the hero's");
  /* the guide */
  assert.strictEqual(S.guideNote(e2, "kayo", "viserai"), "", "no note yet");
  S.setGuide(e2, "kayo", "viserai", "Hold a blue for his arcane.");
  assert.strictEqual(S.guideNote(e2, "kayo", "viserai"), "Hold a blue for his arcane.");
  assert.strictEqual(S.guideNote(e2, "viserai", "kayo"), "", "a note is yours-vs-theirs, not both ways");
  S.setGuide(e2, "kayo", "viserai", "x".repeat(S.GUIDE_MAX + 50));
  assert.strictEqual(S.guideNote(e2, "kayo", "viserai").length, S.GUIDE_MAX, "capped");
});

test("M8: the Daily no longer forces the default board (app.js passes no loadout for it)", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "ui", "app.js"), "utf8");
  assert.ok(!/loadout: "default"/.test(src), "app.js asks no deal for the default board");
});

/* M12: the recommended slot reads data/boards.js (generated by tools/boards.js) through `recommended`: a measured board is made
   legal and wearable; a hero measured with no winner reads "printed"; an unmeasured hero reads "none". Synthetic records, so the
   drill holds whatever the generated file says today. */
test("recommended: a measured cut becomes a legal board; per-order beats field; tried-only is the printed deck; else none", () => {
  const R = {v: 1, boards: {gravy: {field: {cut: [["Limpit, Hop-a-long", null, 2]]}, "kayo.2nd": {cut: [["Barnacle", null, 1]], gear: [], steady: [1, 2, 4], sharp: [2, 3, 4]}}}, tried: {prism: 2}};
  const e2 = {...env, DAWN_BOARDS: R}, x = of("gravy");
  const r = LO.recommended("gravy", "bravo", 0, e2);
  assert.strictEqual(r.kind, "board");
  assert.strictEqual(legal(x, r.board), null);
  assert.strictEqual(cutN(r.board), 2);
  assert.strictEqual(x.d.deck[+Object.keys(r.board.cuts)[0]].name, "Limpit, Hop-a-long");
  const r2 = LO.recommended("gravy", "kayo", 1, e2);
  assert.strictEqual(x.d.deck[+Object.keys(r2.board.cuts)[0]].name, "Barnacle");
  assert.strictEqual(LO.recommended("gravy", "kayo", 0, e2).cut[0].name, "Limpit, Hop-a-long");
  assert.deepStrictEqual([r.won, r.gear, r.barrier], [null, [], 0], "a field board quotes no matchup's games and says nothing of paying");
  assert.deepStrictEqual(LO.recommended("prism", "kayo", 0, e2), {kind: "printed", tried: 2});
  assert.deepStrictEqual(LO.recommended("kayo", "prism", 0, e2), {kind: "none"});
  assert.deepStrictEqual(LO.recommended("gravy", "kayo", 0, env), {kind: "none"});
});

/* v9.05: a matchup's board may wear other equipment. The pieces go on by name over the default board, the record's own games are
   what the slot quotes, and the arcane barrier it wears is summed off the printed keyword. */
test("recommended: a matchup board wears its gear by name, over the default board, and quotes its own games", () => {
  const rec = {gear: ["Nullrune Gloves", "Nullrune Hood", "Nullrune Robe"], cut: [], steady: [10, 20, 48], sharp: [11, 22, 48]};
  const e2 = {...env, DAWN_BOARDS: {v: 1, boards: {kayo: {"blaze.1st": rec}}, tried: {kayo: 3}}}, x = of("kayo");
  const r = LO.recommended("kayo", "blaze", 0, e2), name = i => x.list.find(g => g.i === i).c.name, def = B.boardFor(x.h, x.d, DB, null);
  assert.strictEqual(legal(x, r.board), null);
  assert.deepStrictEqual(rec.gear.filter(n => !r.board.gearIdx.map(name).includes(n)), [], "every named piece is worn");
  assert.strictEqual(r.board.gearIdx.length, def.gearIdx.length, "piece for piece: nothing is left empty");
  assert.deepStrictEqual(r.board.gearIdx.map(name).filter(n => /Claw/.test(n)), def.gearIdx.map(name).filter(n => /Claw/.test(n)), "the weapons stay");
  assert.deepStrictEqual([r.won, r.barrier, cutN(r.board)], [{was: 21, now: 42, n: 96}, 3, 0]);
  assert.strictEqual(LO.recommended("kayo", "blaze", 1, e2).kind, "printed", "the other turn order was not measured ahead: it falls back");
  assert.strictEqual(LO.recommended("kayo", "bravo", 0, e2).kind, "printed");
});

/* J473 (v9.77): THE CARD A HERO MAY START THE GAME WITH is a choice of the board (`start`: a deck entry, or -1 for none). */
const seat0 = (hero, board) => S.deal({ hero, foe: "kayo", seed: "31", first: 0, board }, env).state.sides[0];
const copies = (sd, name) => [].concat(sd.deck, sd.hand, sd.grave, sd.board.map(b => b.card)).filter(c => c.name === name).length;
const none = { gearIdx: [], cuts: {} };

test("Dash starts with the item the board names, with none at -1, and with the list's first when it says nothing", () => {
  const x = of("dash"), ei = n => x.d.deck.findIndex(e => e.name === n), boom = ei("Boom Grenade"), hyper = ei("Hyper Driver");
  const st = b => { const sd = seat0("dash", b); assert.strictEqual(copies(sd, "Boom Grenade"), x.d.deck[boom].q - ((b.cuts || {})[boom] || 0)); assert.strictEqual(copies(sd, "Hyper Driver"), 1);
    return { arena: sd.board.map(e => e.card.name), counters: sd.board.map(e => (sd.counters[e.uid] || {}).steam), n: sd.deck.length + sd.hand.length }; };
  const all = total(x.d);
  assert.deepStrictEqual(st(none), { arena: ["Boom Grenade"], counters: [1], n: all - 1 });
  assert.deepStrictEqual(st({ ...none, start: hyper }), { arena: ["Hyper Driver"], counters: [3], n: all - 1 });
  assert.deepStrictEqual(st({ ...none, start: -1 }), { arena: [], counters: [], n: all });
  assert.deepStrictEqual(st({ gearIdx: [], cuts: { [boom]: 2 } }).arena, ["Hyper Driver"], "both Grenades cut: the next the line allows");
});

test("Fai's Phoenix Flame starts in the graveyard, or stays in the deck", () => {
  const f = b => { const sd = seat0("fai", b); assert.strictEqual(copies(sd, "Phoenix Flame"), 2); return sd.grave.map(c => c.name); };
  assert.deepStrictEqual(f(none), ["Phoenix Flame"]);
  assert.deepStrictEqual(f({ ...none, start: -1 }), []);
});

test("a start this hero may not make is the list's own: too dear, not an item, not in the deck, not a number, another hero", () => {
  const x = of("dash"), names = b => seat0("dash", b).board.map(e => e.card.name);
  const crank = x.d.deck.findIndex(e => e.name === "Crankshaft");
  for(const start of [crank, 999, -2, 1.5, "3", null, {}]){
    assert.ok(!("start" in B.boardFor(x.h, x.d, DB, { ...none, start })), "kept " + JSON.stringify(start));
    assert.deepStrictEqual(names({ ...none, start }), ["Boom Grenade"], JSON.stringify(start));
  }
  const hyper = x.d.deck.findIndex(e => e.name === "Hyper Driver");
  assert.ok(!("start" in B.boardFor(x.h, x.d, DB, { gearIdx: [], cuts: { [hyper]: 1 }, start: hyper })), "its last copy is cut");
  const k = of("kayo"); assert.strictEqual(B.startOf(k.h, k.d, DB, null), null); assert.ok(!("start" in B.boardFor(k.h, k.d, DB, { ...none, start: -1 })));
  assert.deepStrictEqual(env.HEROES.filter(h => env.DECKS[h.k] && B.startOf(h, of(h.k).d, DB, null)).map(h => h.k).sort(), ["dash", "fai"], "the two heroes whose line says so");
});

test("the screen: a tap starts with a card, a tap on the lit one with none; cuts, gear and Reset keep the choice honest", () => {
  const x = of("dash"), hyper = x.d.deck.findIndex(e => e.name === "Hyper Driver"), boom = x.d.deck.findIndex(e => e.name === "Boom Grenade");
  const lit = b => LO.model("dash", b, env).start.picks.filter(p => p.on).map(p => p.card.name);
  let b = null; assert.deepStrictEqual(lit(b), ["Boom Grenade"]);
  b = LO.pickStart("dash", b, hyper, env); assert.deepStrictEqual(lit(b), ["Hyper Driver"]); assert.ok(!LO.model("dash", b, env).isDefault);
  b = LO.toggleGear("dash", b, x.list.find(g => g.s.z === "head").i, env); b = LO.cutOne("dash", b, boom, env); assert.deepStrictEqual(lit(b), ["Hyper Driver"], "a piece and a cut leave it");
  b = LO.pickStart("dash", b, hyper, env); assert.deepStrictEqual(lit(b), []); assert.strictEqual(b.start, -1);
  b = LO.pickStart("dash", b, hyper, env); b = LO.cutOne("dash", b, hyper, env); assert.deepStrictEqual(lit(b), ["Boom Grenade"], "the card that starts was cut");
  b = LO.pickStart("dash", LO.resetBoard("dash", env), boom, env); b = LO.pickStart("dash", b, boom, env); assert.ok(LO.model("dash", b, env).isDefault, "back to the printed start is the untouched board");
  assert.strictEqual(LO.model("kayo", null, env).start, null);
});

test("the deal makes the OTHER phone's board legal too: no eight pieces, no deck under the floor", () => {
  const heroes = Object.fromEntries(env.HEROES.map(h => [h.k, h])), decks = Object.fromEntries(Object.keys(env.DECKS).map(k => [k, G.parseDeck(env.DECKS[k])]));
  const x = of("azalea"), cheat = { gearIdx: x.list.map(g => g.i), cuts: Object.fromEntries(x.d.deck.map((e, i) => [i, e.q])) };
  const m = B.buildMatch({ heroes: ["kayo", "azalea"], boards: [B.defaultBoard(heroes.kayo, decks.kayo, DB), cheat], first: 0, seed: "s" }, { db: DB, heroes, decks });
  const w = m.builds[1].gear.map(g => g.gi);
  assert.strictEqual(m.builds[1].deck.length, B.DECK_FLOOR); assert.ok(w.length < x.list.length && w.length <= 7, "wearing " + w.length + " of " + x.list.length);
  assert.strictEqual(legal(x, B.boardFor(x.h, x.d, DB, cheat)), null);
  /* J528 (Gemini): a board that names no gear was dealt unchecked, 33 cards and eight pieces: it wears the default gear, and its cuts stop at the floor */
  const k = of("kayo"), bare = { cuts: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(i => [i, 3])) };
  for(const [b, n] of [[bare, B.DECK_FLOOR], [{ cuts: { 0: 1 } }, null], [{}, null], [null, null]]){
    const s = B.buildMatch({ heroes: ["kayo", "azalea"], boards: [b, null], first: 0, seed: "s" }, { db: DB, heroes, decks }).builds[0], full = k.d.deck.reduce((a, e) => a + e.q, 0);
    assert.strictEqual(s.deck.length, n || full - (b && b.cuts ? 1 : 0), JSON.stringify(b));
    assert.deepStrictEqual(s.gear.map(g => g.gi).sort(), B.defaultBoard(k.h, k.d, DB).gearIdx.slice().sort(), JSON.stringify(b));
  }
  /* and every legal board comes through as it was sent, in the lobby's sorted spelling */
  for(const h of env.HEROES.filter(h => env.DECKS[h.k])) for(const old of [false, true]){
    const b = B.defaultBoard(h, decks[h.k], DB, old), sent = { gearIdx: b.gearIdx.slice().sort((p, q) => p - q), cuts: {} };
    assert.deepStrictEqual(B.boardFor(h, decks[h.k], DB, sent).gearIdx.slice().sort((p, q) => p - q), sent.gearIdx, h.k);
  }
});
