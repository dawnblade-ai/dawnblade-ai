/* CRESCENDO's mat pages (ui/mat.js `model`, no browser): your board is the page to the left of the table, theirs the page to the
   right, each laid out the way the stream's mat is (docs/crescendo/MAT.md, SCREENS-MAT.md). From REAL deals of the pinned pool,
   read only through DawnView.view and DawnGame.slotOf / gearDef: every zone in its cell on both pages, their page is yours turned
   180 degrees, the weapon rule (two hands, two one-handers, an off-hand, a quiver), backs stay backs, their arsenal is never
   faced, piles newest first, the soul and the banished counts, and no card on a mat ever carries data-uid (the director
   resolves [data-uid] with querySelector: a copy would steal its flights). Each rule has been sabotaged once (SCREENS-MAT.md).
   The DOM half (a rendered mat has no data-uid) runs where htm and preact-render-to-string resolve (a scratch dir on NODE_PATH:
   the repo keeps zero dependencies) and is asserted on the source everywhere. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const W = require("./helpers/extract").loadData();
const ROOT = path.join(__dirname, "..");
const env = { ...W, DAWN_POOL: require("../data/pool.js") };
Object.entries({ DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnView: "view", DawnPriority: "priority", DawnEffects: "effects" })
  .forEach(([k, f]) => { env[k] = require(path.join(ROOT, "engine", f + ".js")); });
const S = require("../ui/session.js"), M = require("../ui/mat.js");
const GAME = { slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef };
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

const deal = (hero, foe, seed) => S.deal({ hero, foe: foe || "viserai", seed: seed || "1", first: 0 }, env).state;
const modelOf = (st, owner, o) => M.model(env.DawnView.view(st, 0), owner, { viewer: 0, game: GAME, hero: null, name: "Foe", ...(o || {}) });
/* a seat's side patched (a real deal moved on: cards taken from its own deck into a zone) */
const withSide = (st, seat, f) => { const sides = st.sides.slice(); sides[seat] = f({ ...sides[seat] }); return { ...st, sides }; };
const stock = (st, seat, zone, n) => withSide(st, seat, sd => { const take = sd.deck.slice(0, n); sd.deck = sd.deck.slice(n); sd[zone] = zone === "pitch" ? (sd[zone] || []).concat(take) : take.reverse().concat(sd[zone] || []); return sd; });   /* as the engine files them */
const cellsOf = m => Object.keys(m.cells).filter(k => m.cells[k]);

/* ---------- the grid ---------- */

test("the grid is the classic board turned toward its owner: three columns by seven rows, one cell each", () => {
  const rows = [["legs", "chest", "head"], [null, "arms", null], [null, "weapon", null], ["arsenal", "hero", null], [null, "weapon2", null], [null, "pitch", null], ["banish", "deck", "gy"]];
  rows.forEach((r, ri) => r.forEach((k, ci) => { if(k) assert.deepStrictEqual({ ...M.GRID[k] }, { col: ci, row: ri }, k + " sits at column " + ci + ", row " + ri); }));
  assert.strictEqual(Object.keys(M.GRID).length, 12);
  const seen = new Set(Object.values(M.GRID).map(g => g.col + "," + g.row));
  assert.strictEqual(seen.size, 12, "no two cells share a place");
});

test("their page is your page turned 180 degrees, computed from the one constant", () => {
  Object.keys(M.GRID).forEach(k => {
    const a = M.place(k, "you"), b = M.place(k, "opp");
    assert.deepStrictEqual({ ...b }, { col: 2 - a.col, row: 6 - a.row }, k);
    assert.deepStrictEqual(M.turn(M.turn(a)), { ...a }, "turning twice is where you started");
  });
  assert.deepStrictEqual({ ...M.place("gy", "opp") }, { col: 0, row: 0 }, "their graveyard is nearest the table, top row");
  assert.deepStrictEqual({ ...M.place("arsenal", "opp") }, { col: 2, row: 3 }, "their arsenal is at the outer right");
  assert.ok(Object.isFrozen(M.GRID), "one constant, not editable at run time");
});

/* J604 (user, 2027-01-02): "The boards need to be mirrored left/right when the player is going second". */
test("going second, both boards are mirrored left to right: the outer column is the edge the player sits at, and no row moves", () => {
  ["you", "opp"].forEach(who => {
    Object.keys(M.GRID).forEach(k => { const a = M.place(k, who), b = M.place(k, who, true);
      assert.deepStrictEqual({ ...b }, { col: 2 - a.col, row: a.row }, who + " " + k); });
    assert.deepStrictEqual({ ...M.placeBrood(who, true) }, { col: 2 - M.placeBrood(who).col, row: M.placeBrood(who).row });
    assert.deepStrictEqual({ ...M.placeMark(who, true) }, { col: 2 - M.placeMark(who).col, row: M.placeMark(who).row });
  });
  assert.strictEqual(M.place("arsenal", "you", true).col, 2, "your arsenal is at the screen's right edge, where you sit");
  assert.strictEqual(M.place("arsenal", "opp", true).col, 0, "theirs at the left edge");
  assert.deepStrictEqual(["you", "opp"].map(w => [M.sideOf(w, false), M.sideOf(w, true)]), [["l", "r"], ["r", "l"]]);
});

/* ---------- the weapon rule ---------- */

const gearAt = (m, k) => m.cells[k] && m.cells[k].card && m.cells[k].card.name;

test("every piece of gear lands in the cell its zone names, on both boards", () => {
  const st = deal("iyslander", "viserai", "1");
  [0, 1].forEach(o => {
    const m = modelOf(st, o), sd = st.sides[o];
    sd.gear.forEach(g => { const z = GAME.slotOf(g).z;
      const k = ["head", "chest", "arms", "legs"].includes(z) ? z : "weapon";
      assert.strictEqual(gearAt(m, k), g.name, `${g.name} (${z}) belongs in ${k}`); });
    assert.strictEqual(m.cells.weapon2, null, "a hero with one two-hander has an empty second weapon cell");
  });
});

test("the weapon rule: a two-hander is WEAPON, two one-handers fill both, an off-hand and a quiver are WEAPON 2", () => {
  const two = modelOf(deal("arakni", "viserai", "1"), 0);
  assert.strictEqual(gearAt(two, "weapon"), "Mark of the Huntsman");
  assert.strictEqual(gearAt(two, "weapon2"), "Mark of the Huntsman");
  assert.notStrictEqual(two.cells.weapon.card.uid, two.cells.weapon2.card.uid, "two different pieces");
  const off = modelOf(deal("lyath", "viserai", "1"), 0);
  assert.strictEqual(gearAt(off, "weapon"), "Titan's Fist", "the one-hander is the weapon");
  assert.strictEqual(gearAt(off, "weapon2"), "Stonewall Impasse", "the off-hand is weapon 2");
  const qv = modelOf(deal("azalea", "viserai", "1"), 0);
  assert.strictEqual(gearAt(qv, "weapon"), "Death Dealer", "the two-hander is the weapon even though the quiver comes first in the loadout");
  assert.strictEqual(gearAt(qv, "weapon2"), "Crow's Nest", "the quiver is weapon 2");
  const lone = modelOf(deal("gravy", "viserai", "1"), 0);
  assert.strictEqual(lone.cells.weapon, null, "an off-hand alone leaves WEAPON empty");
  assert.strictEqual(gearAt(lone, "weapon2"), "Compass of Sunken Depths");
});

test("a piece with no cell of its own stacks onto its zone with a count, never a new cell", () => {
  let st = deal("iyslander", "viserai", "1");
  const extra = st.sides[0].gear.find(g => GAME.slotOf(g).z === "head");
  st = withSide(st, 0, sd => { sd.gear = sd.gear.concat([{ ...extra, uid: "dupe-head" }]); return sd; });
  const m = modelOf(st, 0);
  assert.strictEqual(m.cells.head.n, 2);
  assert.ok(cellsOf(m).every(k => k in M.GRID), "only the twelve cells exist");
});

test("spent: a used weapon is spent, a tapped hero is tapped, equipment is never spent", () => {
  let st = deal("arakni", "viserai", "1");
  st = withSide(st, 0, sd => { sd.heroTapped = true; sd.gear = sd.gear.map(g => /1h/.test(GAME.slotOf(g).z) && !sd._done ? (sd._done = true, { ...g, used: true }) : g); return sd; });
  const m = modelOf(st, 0);
  assert.strictEqual(m.cells.weapon.spent, true);
  assert.strictEqual(m.cells.weapon2.spent, false);
  assert.strictEqual(m.hero.tapped, true);
  ["legs", "chest", "head", "arms"].forEach(k => m.cells[k] && assert.strictEqual(m.cells[k].spent, false, k));
});

/* ---------- backs stay backs ---------- */

test("their arsenal is always a back; yours shows its face; a hidden piece of gear is a back and never opens", () => {
  let st = deal("iyslander", "viserai", "1");
  const theirs = st.sides[1].deck[0], mine = st.sides[0].deck[0];
  st = withSide(withSide(st, 1, sd => { sd.arsenal = theirs; sd.deck = sd.deck.slice(1); return sd; }), 0, sd => { sd.arsenal = mine; sd.deck = sd.deck.slice(1); return sd; });
  const opp = modelOf(st, 1).cells.arsenal, you = modelOf(st, 0).cells.arsenal;
  assert.strictEqual(opp.back, true); assert.strictEqual(opp.card, null); assert.strictEqual(opp.face, false);
  assert.strictEqual(you.face, true); assert.strictEqual(you.card.uid, mine.uid); assert.strictEqual(you.back, false);
  /* even an arsenal both seats have seen (face up) is never faced on their page */
  const up = withSide(st, 1, sd => { sd.arsenal = { ...sd.arsenal, _faceUp: true }; return sd; });
  const o2 = modelOf(up, 1).cells.arsenal;
  assert.strictEqual(o2.back, true); assert.strictEqual(o2.card, null, "their arsenal never shows a face");
  /* J49 (v7.89): YOUR arsenal is marked "Face down" only while it is — Death Dealer puts an arrow face-up and the pill stood over it */
  assert.strictEqual(you.down, true, "yours, face down: the pill");
  const mineUp = withSide(st, 0, sd => { sd.arsenal = { ...sd.arsenal, _faceUp: true }; return sd; });
  const y2 = modelOf(mineUp, 0).cells.arsenal;
  assert.strictEqual(y2.down, false, "yours, face up: no 'Face down' pill"); assert.strictEqual(y2.up, true);
  assert.strictEqual(y2.face, true); assert.strictEqual(y2.card.uid, mine.uid);
  /* face-down gear: the view hides it, the mat draws a back in a free cell */
  const sd0 = st.sides[1], pick = sd0.gear.find(g => GAME.slotOf(g).z === "legs");
  const down = withSide(st, 1, sd => { sd.gear = sd.gear.map(g => g === pick ? { ...g, _faceDown: true } : g); return sd; });
  const m = modelOf(down, 1), backs = cellsOf(m).filter(k => m.cells[k].back && ["legs", "chest", "head", "arms", "weapon2"].includes(k));
  assert.strictEqual(backs.length, 1, "one face-down piece, one back");
  assert.strictEqual(m.cells[backs[0]].card, null, "the back carries no card");
  assert.ok(!JSON.stringify(m).includes(pick.name), "the model never names the face-down piece");
});

test("their deck is a back with a count, never a card; their hand is a count only", () => {
  const st = deal("iyslander", "viserai", "1"), m = modelOf(st, 1), v = env.DawnView.view(st, 0);
  assert.strictEqual(m.cells.deck.back, true); assert.strictEqual(m.cells.deck.card, null);
  assert.strictEqual(m.cells.deck.n, v.sides[1].deck.length);
  assert.strictEqual(m.counts.hand, v.sides[1].hand.length);
  assert.ok(!("hand" in m) && !JSON.stringify(m).includes(st.sides[1].hand[0].name + '"'), "no hand card is in the model");
});

/* ---------- the piles ---------- */

test("the graveyard shows its top card and a count; the pile lists newest first", () => {
  const st = stock(deal("iyslander", "viserai", "1"), 1, "grave", 7), g = st.sides[1].grave, m = modelOf(st, 1);
  assert.strictEqual(m.cells.gy.n, 7);
  assert.strictEqual(m.cells.gy.card.uid, g[0].uid, "the top card is the newest");
  assert.deepStrictEqual(m.piles.gy.map(c => c.uid), g.map(c => c.uid), "newest first");
});

/* v9.79: the mat read the graveyard from its old end, so its first card stayed on top all game. The engine is asked here, not a made-up pile. */
test("in real games the card that went in last is the one on top, in every pile", () => {
  const env = require("../tools/reports.js").pageEnv(), J = env.DawnJudge, SP = env.DawnSparring, seen = {grave: 0, banish: 0, soul: 0, pitch: 0}; env.DawnUISession = require("../ui/session.js");
  for(const hero of ["boltyn", "dash", "briar"]) for(const seed of ["top-1", "top-2"]){
    let g = env.DawnUISession.deal({hero, foe: "briar", seed, first: 0, askPitch: true, board: null}, env).state;
    for(let k = 0; k < 400 && !g.over; k++){
      const s = J.waitingOn(g); if(s == null) break; const o = J.reduce(g, SP.act(g, s) || {t: "pass"}, s); if(o.error) break;
      for(const z of Object.keys(seen)){ const had = new Set(g.sides[0][z].map(c => c.uid)), now = o.state.sides[0][z], fresh = now.filter(c => !had.has(c.uid));
        if(!had.size || fresh.length !== 1 || now.length !== had.size + 1) continue;
        const m = modelOf(o.state, 0), cell = m.cells[z === "grave" ? "gy" : z]; seen[z]++;
        assert.strictEqual(m.piles[z === "grave" ? "gy" : z].filter(c => !c.back)[0].uid, fresh[0].uid, hero + " " + seed + ": the newest card of " + z + " is listed first");
        if(cell) assert.strictEqual(cell.card.uid, fresh[0].uid, hero + " " + seed + ": the newest card of " + z + " lies on top"); }
      g = o.state; } }
  for(const z of Object.keys(seen)) assert.ok(seen[z] > 0, "no " + z + " grew by one: " + JSON.stringify(seen));
});

test("banished counts its intimidated cards as backs, and the pile lists them as backs, newest first", () => {
  let st = stock(deal("iyslander", "viserai", "1"), 1, "banish", 1);
  st = stock(st, 1, "intimidated", 1);
  const m = modelOf(st, 1), real = st.sides[1].banish[0];
  assert.strictEqual(m.cells.banish.n, 2, "the banished card and the intimidated one");
  assert.strictEqual(m.cells.banish.card.uid, real.uid, "the zone shows the face of the real banished card");
  assert.strictEqual(m.piles.banish.length, 2);
  assert.ok(m.piles.banish[0].hidden && m.piles.banish[0].back, "the intimidated card is a back, newest first");
  assert.strictEqual(m.piles.banish[1].uid, real.uid);
  assert.ok(!JSON.stringify(m.piles.banish[0]).includes(st.sides[1].intimidated[0].name), "a face-down card is never named");
  /* even on your own page, where the view may let you see the card, the mat draws a back (CR 8.5.10: it is banished face down) */
  const mine = stock(deal("iyslander", "viserai", "1"), 0, "intimidated", 1), mm = modelOf(mine, 0);
  assert.ok(mm.piles.banish[0].hidden && mm.piles.banish[0].back && !JSON.stringify(mm.piles.banish).includes(mine.sides[0].intimidated[0].name), "your own intimidated card is a back too");
  const only = modelOf(stock(deal("iyslander", "viserai", "1"), 1, "intimidated", 1), 1).cells.banish;
  assert.deepStrictEqual([only.n, only.back, only.card], [1, true, null], "an intimidated card alone is a back");
});

test("the pitch is this turn's pitched cards, newest first, fanned (the last three); the other seat sees the cards, not their order", () => {
  /* the owner's own board (seat 0 viewing seat 0): the zone's order is theirs to see */
  const st = stock(deal("iyslander", "viserai", "1"), 0, "pitch", 4), p = st.sides[0].pitch, m = modelOf(st, 0);
  assert.strictEqual(m.cells.pitch.n, 4);
  assert.deepStrictEqual(m.cells.pitch.fan.map(c => c.uid), p.slice(-3).map(c => c.uid));
  assert.strictEqual(m.piles.pitch[0].uid, p[p.length - 1].uid);
  /* v7.30: the ORDER of a pitch zone is the order it goes under the deck (CR 4.4.3c, hidden information): from the other seat the
     same four cards, in an order that does not move when the owner reorders */
  const st1 = stock(deal("iyslander", "viserai", "1"), 1, "pitch", 4), p1 = st1.sides[1].pitch.map(c => String(c.uid));
  const theirs = modelOf(st1, 1), rev = withSide(st1, 1, sd => { sd.pitch = sd.pitch.slice().reverse(); return sd; });
  assert.strictEqual(theirs.cells.pitch.n, 4);
  assert.deepStrictEqual(theirs.piles.pitch.map(c => String(c.uid)).sort(), p1.slice().sort(), "the same cards");
  assert.deepStrictEqual(modelOf(rev, 1).piles.pitch.map(c => c.uid), theirs.piles.pitch.map(c => c.uid), "the owner's order does not show");
});

test("the soul is a public count under the hero: three cards, newest first, the same count from either seat", () => {
  const st = stock(deal("boltyn", "viserai", "1"), 0, "soul", 3), s = st.sides[0].soul;
  const mine = modelOf(st, 0), theirs = M.model(env.DawnView.view(st, 1), 0, { viewer: 1, game: GAME, hero: null, name: "Boltyn" });
  assert.strictEqual(mine.hero.soulN, 3);
  assert.deepStrictEqual(mine.piles.soul.map(c => c.uid), s.map(c => c.uid));
  assert.strictEqual(theirs.hero.soulN, 3, "the soul is public (RULING 2026-11-07)");
  assert.strictEqual(theirs.piles.soul.length, 3);
  assert.strictEqual(modelOf(deal("boltyn", "viserai", "1"), 0).hero.soulN, 0, "no soul, no count");
});

/* ---------- the model's contract ---------- */

test("model: titles, counts, the hero with no card to draw, and nothing mutated", () => {
  const st = deal("iyslander", "viserai", "1"), v = env.DawnView.view(st, 0), before = JSON.stringify(v);
  const you = M.model(v, 0, { viewer: 0, game: GAME, hero: null, name: "You" }), opp = M.model(v, 1, { viewer: 0, game: GAME, hero: null, name: "Viserai, Rune Blade" });
  assert.strictEqual(JSON.stringify(v), before, "the view is read, never written");
  assert.deepStrictEqual([you.who, opp.who], ["you", "opp"]);
  assert.strictEqual(you.title, "Your board"); assert.strictEqual(opp.title, "Viserai");
  for(const [name, title] of [["You", "Your board"], ["Enigma, Ledger of Ancestry", "Enigma"]]) assert.strictEqual(M.model(v, 0, { viewer: 0, game: GAME, hero: null, name }).title, title, "a game of somebody else's is watched under its hero's name (v9.97)");
  assert.deepStrictEqual(you.counts, { hand: v.sides[0].hand.length, int: v.sides[0].int });
  assert.strictEqual(you.hero.card, null, "no hero card: the zone is an outline with the hero's name");
  assert.strictEqual(you.hero.name, "Iyslander");
  const hero = { uid: "h0", name: "Iyslander", img: "x" };
  assert.strictEqual(M.model(v, 0, { viewer: 0, game: GAME, hero, name: "You" }).hero.card, hero);
  assert.deepStrictEqual(you.piles, { gy: [], banish: [], pitch: [], soul: [] });
});

/* ---------- no data-uid, ever ---------- */

test("a card drawn on a mat or in the pile browser carries data-muid and NEVER data-uid (source)", () => {
  const mat = read("ui/mat.js"), pan = read("ui/panels.js"), card = read("ui/card.js");
  const code = s => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:\\])\/\/[^\n]*/g, "$1");
  assert.ok(!/data-uid/.test(code(mat)), "ui/mat.js mentions data-uid");
  const pile = pan.match(/function Pile[\s\S]*?\nfunction Options/)[0];
  assert.ok(pile.length > 200 && !/data-uid/.test(code(pile)), "the pile browser mentions data-uid");
  [[mat, 6], [pile, 2]].forEach(([src, min]) => {
    const uses = [...src.matchAll(/<\$\{(?:F|K\.Face|B|K\.Back)\}[^>]*>/g)].map(m => m[0]);
    assert.ok(uses.length >= min, "the sources draw cards through Face and Back (" + uses.length + ")");
    uses.forEach(u => assert.ok(/muid=/.test(u), "a Face or Back without muid: " + u));
  });
  assert.match(card, /data-uid=\$\{p\.muid != null \? undefined : c\.uid\}/, "Face drops data-uid when muid is set");
  assert.match(card, /data-muid=\$\{p\.muid != null \? p\.muid : undefined\}/);
  assert.ok((card.match(/data-muid=/g) || []).length >= 2, "Face and Back both emit data-muid");
});

test("every box name a mat draws is mat-<who>-*, so the drives and the director's layout never match a table box", () => {
  const src = read("ui/mat.js");
  const names = [...src.matchAll(/data-b=\$\{([^}]*)\}/g)].map(m => m[1]).concat([...src.matchAll(/data-b="([^"]*)"/g)].map(m => '"' + m[1] + '"'));
  assert.ok(names.length >= 8);
  names.forEach(n => assert.ok(/^"mat-/.test(n.trim()), "box name not under mat-: " + n));
  assert.match(src, /"mat-" \+ m\.who/);
});

/* THE PLAYMAT (user, 2026-12-24): the hero's faded art under the board, turned to face its owner, the face in the open strip. The boxes at every
   phone size are tools/ui-mat-drive.js's; here: whose picture, which way it is turned, and that no hero is left without his place on it. */
test("the playmat: each board wears its own hero's art, the large printing over the small one, turned with the cards", () => {
  const heroes = env.HEROES.map(h => h.k);
  assert.deepStrictEqual(heroes.filter(k => !(M.FACE[k] > .13 && M.FACE[k] < .4)), [], "a hero of the format whose face was never placed (ui/mat.js FACE: measure it on the card)");
  assert.deepStrictEqual(Object.keys(M.FACE).filter(k => !heroes.includes(k)), [], "a face for a hero who is not in the format");
  const st = deal("boltyn", "viserai", "4"), art = "https://x/media/cards/normal/SBL001.webp";
  const m = modelOf(st, 0, { art });
  assert.deepStrictEqual(m.cloth, { art, big: "https://x/media/cards/large/SBL001.webp", face: M.FACE.boltyn });
  assert.strictEqual(modelOf(st, 0, { art, home: false }).cloth.face, M.clothOf("nobody", art).face, "another face of the hero (an Agent) is laid at the usual height");
  assert.strictEqual(modelOf(st, 0, {}).cloth, null, "no picture, no cloth");
  assert.strictEqual(M.clothOf("kayo", "data:x").big, "data:x", "a picture from elsewhere is itself");
  assert.deepStrictEqual([0, 1].map(i => modelOf(st, i, { art }).turn), [0, 1].map(i => st.turnPlayer === i), "the mat of whoever's turn it is burns brighter");
  const css = read("ui/mat.css").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(css, /\.mat-page\{[^}]*--turn:90deg/); assert.match(css, /\.mat-page\.r\{[^}]*--turn:-90deg/); assert.ok(!/\.mat-page\.(opp|you)\b[^{]*\{[^}]*(--turn|--sd|left:|right:)/.test(css), "which way a card lies is the side of its page, never whose it is (J604)");
  assert.match(css, /\.mat-page \.cart\{[^}]*rotate\(var\(--turn\)\)/, "the art turns by the seat's own quarter turn");
  assert.match(css, /\.mat-page \.mc \.cd\{[^}]*rotate\(var\(--turn\)\)/, "and so does every card on it: one number for both");
  assert.match(css, /\.mat-page \.mg\{[^}]*place-content:space-evenly/, "the free room is shared evenly, edges included");
  assert.match(read("ui/table.js"), /art: ctx\.art\[who\]/, "the table hands each board its own seat's picture");
});

test("a rendered mat has no data-uid and every cell in its grid place (where preact-render-to-string resolves)", t => {
  let h, htm, render;
  try { ({ h } = require("preact")); htm = require("htm"); render = require("preact-render-to-string"); render = render.render || render; } catch(e){ return; }   /* the repo keeps zero deps: asserted on the source above */
  const SELF = { htmPreact: { html: htm.bind(h), h } }; global.self = SELF;
  for(const k of Object.keys(require.cache)) if(/\/ui\/(card|mat)\.js$/.test(k)) delete require.cache[k];
  SELF.DawnUICard = require("../ui/card.js");
  const RM = require("../ui/mat.js");
  let st = stock(deal("boltyn", "viserai", "4"), 0, "soul", 2); st = stock(st, 0, "grave", 3);
  [0, 1].forEach(o => {
    const m = RM.model(env.DawnView.view(st, 0), o, { viewer: 0, game: GAME, hero: { uid: "h", name: "Hero", img: "x" }, name: "Foe" });
    const out = render(h(RM.Mat, { m, on: {}, page: m.who })), turned = render(h(RM.Mat, { m, on: {}, page: m.who, second: true }));
    assert.ok(out.includes(`class="mat-page ${m.who} ${o ? "r" : "l"}`) && turned.includes(`class="mat-page ${m.who} ${o ? "l" : "r"}`), "the page says which side it is on");
    assert.ok(!/data-uid/.test(out), "a data-uid in the rendered mat");
    assert.ok(/data-muid/.test(out));
    cellsOf(m).concat(["hero"]).forEach(k => {
      const g = RM.place(k, m.who), re = new RegExp('data-b="mat-' + m.who + "-" + k + '"[^>]*grid-column:' + (g.col + 1) + ";grid-row:" + (g.row + 1) + '"');
      assert.ok(re.test(out), `${m.who} ${k} is not at column ${g.col + 1}, row ${g.row + 1}`);
      assert.ok(new RegExp('data-b="mat-' + m.who + "-" + k + '"[^>]*grid-column:' + (3 - g.col) + ";grid-row:" + (g.row + 1) + '"').test(turned), `${m.who} ${k} is not mirrored when you go second`);
    });
  });
  delete global.self;
});

/* ALPHA M6, THE J24 ROW: the mat stamped a weapon's PRINTED power; it swings for `judge.effPowerNow` (counters, a gate already true).
   Mark of the Huntsman prints 1 and "+1 if attacking a marked hero": against an unmarked foe the cell says 1 with no mark, against a
   marked one 2, ringed up. The reader is the table's mctx.pow (ui/table.js). */
test("M6 J24: a weapon's mat stamp is its live power (effPowerNow), marked when it is not the printed one", () => {
  const K = require("../ui/card.js"), J = env.DawnJudge;
  const st0 = deal("arakni", "viserai", "m6");
  const wpn = st0.sides[0].gear.find(g => g.name === "Mark of the Huntsman");
  assert.ok(wpn, "Arakni opens with Mark of the Huntsman (the fixture moved)");
  const powOf = st => uid => { const e = J.effPowerNow(st, 0, uid, "weapon"); return e ? e.power : null; };
  const cellOf = st => Object.values(modelOf(st, 0, { pow: powOf(st) }).cells).find(c => c && c.card && c.card.uid === wpn.uid);
  const plain = cellOf(st0), pst = K.stamps(plain.card, "mat", plain.def, null, plain.pow != null ? { power: plain.pow } : null);
  assert.strictEqual(plain.pow, 1); assert.deepStrictEqual(pst.find(s => s[0] === "pow"), ["pow", 1]);
  const st1 = withSide(st0, 1, sd => ({ ...sd, marked: true }));
  const live = cellOf(st1), lst = K.stamps(live.card, "mat", live.def, null, { power: live.pow });
  assert.strictEqual(live.pow, 2, "against a marked hero it swings for 2");
  assert.deepStrictEqual(lst.find(s => s[0] === "pow"), ["pow", 2, "up"]);
});

/* ---------- the brood (J55): Arakni's Agents beside her, from the judge's reader, never card text ---------- */

test("the brood: a hero who may become an Agent shows them all beside her; once she is one, the hero cell is that Agent", () => {
  const J = env.DawnJudge, B = env.DawnBuild;
  const st = deal("arakni", "kayo", "1");
  const a = J.agentsNow(st, 0);
  assert.strictEqual(a.cls, "chaos", "the class word comes off her printed line");
  assert.strictEqual(a.agents.length, 6, "the six Chaos Demi-Heroes of the pool");
  assert.deepStrictEqual(a.agents.map(c => c.name), a.agents.map(c => c.name).slice().sort((x, y) => x.localeCompare(y)), "in the transformation's own order");
  assert.strictEqual(a.now, null, "at home she is herself");
  assert.strictEqual(J.agentsNow(st, 1), null, "a hero with no brood has none");
  const home = modelOf(st, 0, { brood: a });
  assert.strictEqual(home.brood.cards.length, 6);
  assert.ok(home.brood.cards.every(c => /^agent0-\d$/.test(c.uid) && !c.now), "copies carry their own uids; none is her yet");
  assert.strictEqual(home.hero.agent, null);
  assert.strictEqual(modelOf(st, 1, { brood: J.agentsNow(st, 1) }).brood, null, "no brood cell for Kayo");
  /* the transformation, as effects.js makes it: the Agent's ability half over the build, `_brood` keeping her home record */
  const b = J.bOf(st, 0), pick = B.agentsOf(J.getDb ? J.getDb() : null, "chaos")[3] || null;
  const rec = pick || { n: a.agents[3].name, tx: a.agents[3].tx, tt: a.agents[3].tt };
  const st2 = { ...st, builds: [Object.assign({}, b, B.heroAbilities(rec, rec.n), { _brood: b.heroRec }), st.builds[1]] };
  const a2 = J.agentsNow(st2, 0);
  assert.strictEqual(a2.now, a.agents[3].name, "the one she IS now");
  assert.strictEqual(a2.agents.length, 6, "an Agent still reads its brood through her home record");
  const m2 = modelOf(st2, 0, { brood: a2, hero: { name: "Arakni, Web of Deceit", uid: "h" } });
  assert.strictEqual(m2.hero.agent, a.agents[3].name);
  assert.strictEqual(m2.hero.card.name, a.agents[3].name, "the hero cell shows the Agent she has become");
  assert.deepStrictEqual(m2.brood.cards.filter(c => c.now).map(c => c.name), [a.agents[3].name], "exactly one marked");
});

test("the brood sits where no zone does, turned with the page; the table asks the judge for it", () => {
  const seen = new Set(Object.values(M.GRID).map(g => g.col + "," + g.row));
  assert.ok(!seen.has(M.BROOD.col + "," + M.BROOD.row), "the brood spot is free on your page");
  assert.deepStrictEqual({ ...M.placeBrood("opp") }, M.turn(M.BROOD), "and turned on theirs");
  assert.ok(!("brood" in M.GRID), "not one of the twelve CR zones");
  assert.ok(/brood:[^\n]*J\.agentsNow\(state, who\)/.test(read("ui/table.js")), "the table passes the judge's reader");
  assert.ok(!/demi-hero|chaos/i.test(read("ui/mat.js").replace(/\/\*[\s\S]*?\*\//g, "")), "the mat reads no card text");
});

test("J200: the mat page shows the Marked card beside a marked hero, on a spot no zone or brood uses", () => {
  const card = {name: "Marked", img: "x"}, st = withSide(deal("arakni", "enigma", "2"), 1, sd => ({...sd, marked: true}));
  assert.strictEqual(modelOf(st, 1, {markCard: card}).mark.name, "Marked");
  assert.strictEqual(modelOf(st, 0, {markCard: card}).mark, null);
  const seen = new Set(Object.values(M.GRID).concat([M.BROOD]).map(g => g.col + "," + g.row));
  assert.ok(!seen.has(M.MARK.col + "," + M.MARK.row));
  assert.deepStrictEqual({...M.placeMark("opp")}, M.turn(M.MARK));
});

/* J557 (a player, 2026-12-31): "Created 3 runechants but hero didn't flip. Also, when you inspect the hero card I think you should be able to see
   both sides". The rules had turned him over; the page went on drawing the side he sat down with. */
test("J557: a hero who turned over is his other side on the mat and in the bar, and himself again when he turns back", () => {
  const J = env.DawnJudge, E = env.DawnEffects || require("../engine/effects.js"), MD = require("../ui/model.js"), st = deal("viseraibw", "prism", "3"), db = env.DawnCards.poolDb(env.DAWN_POOL);
  const f = J.facesNow(st, 0);
  assert.deepStrictEqual([f.cards.map(c => c.name), f.now], [["Viserai, Between Worlds", "Viserai, Usurper"], "Viserai, Between Worlds"], "the side he sat down with first");
  assert.ok(f.cards.every(c => c.img) && f.cards[0].img !== f.cards[1].img && /BACK/.test(f.cards[1].img), "each side wears its own picture");
  assert.strictEqual(J.facesNow(st, 1), null, "a hero printed on one side has none");
  assert.strictEqual(MD.formOf(st, 0), null, "before he turns he is the card he sat down with");
  const over = E.traverse(st, 0, db), back = E.traverse(over.game, 0, db); assert.ok(over.ok && back.ok, over.msg + back.msg);
  assert.deepStrictEqual([J.facesNow(over.game, 0).now, J.facesNow(over.game, 0).cards.map(c => c.name)], ["Viserai, Usurper", f.cards.map(c => c.name)], "the same two, the other one up");
  assert.strictEqual(MD.formOf(over.game, 0).n, "Viserai, Usurper", "the bar asks for the side that is up");
  assert.strictEqual(MD.formOf(back.game, 0), null, "and for the first one again when he turns back");
  assert.strictEqual(J.facesNow(back.game, 0).now, "Viserai, Between Worlds");
  const t = read("ui/table.js"); assert.ok(/faceNamed = [^\n]*J\.facesNow\(state, i\)/.test(t) && /mctx = who[^\n]*hero: heroNow\(who\)/.test(t), "the bar, the beat and the mat read one answer");
});
