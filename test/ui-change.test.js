/* ============================================================
   ui-change.test.js — NOTHING CHANGES SILENTLY (ui/change.js, ui/arena.js; V4, the visual chapter; docs/crescendo/MOTION.md 3.20)

   The promise: whatever a step did to the board, the table shows, once, and names nothing the reader may not know. So `changes` is held to the
   ENGINE over whole self-played games (every permanent, piece of gear and pile, counted again here from the two states), the words to the feed's
   own sentences, the pictures to the kinds of change, and the waiting slots to the one thing that must never happen: a card in play nobody can see.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../ui/change.js"), D = require("../ui/director.js"), AV = require("../ui/announce-view.js"), AR = require("../ui/arena.js");
const V = require("../engine/view.js"), G = require("../engine/game.js"), TOY = require("./helpers/toydom.js");
const {skip, games} = require("./helpers/uigames.js");
const fs = require("fs"), path = require("path");

const uids = l => new Set((l || []).filter(c => c && c.uid != null).map(c => String(c.uid)));
const minus = (a, b) => [...a].filter(x => !b.has(x)).sort();
const ofKind = (items, seat, ...ks) => items.filter(x => x.seat === seat && ks.includes(x.k)).map(x => String(x.uid)).sort();

test("every permanent that came or went, and every piece of gear that wore or broke, is told: over whole games, from either seat", {skip}, () => {
  const n = {arrive: 0, leave: 0, wear: 0, broke: 0, token: 0};
  for(const g of games()) for(const st of g.steps) for(const viewer of [0, 1]){
    const items = C.changes(st, viewer), at = `${g.key} T${st.next.turn} ${JSON.stringify(st.action)}`;
    for(const i of [0, 1]){
      const p = st.prev.sides[i], q = st.next.sides[i], P = uids(p.board), Q = uids(q.board);
      assert.deepEqual(ofKind(items, i, "arrive"), minus(Q, P), at + ": arrived");
      assert.deepEqual(ofKind(items, i, "leave"), minus(P, Q), at + ": left");
      const gone = (p.gear || []).filter(x => !(q.gear || []).some(y => y.uid === x.uid)), worn = (p.gear || []).filter(x => { const y = (q.gear || []).find(z => z.uid === x.uid); return y && !y.destroyed && G.gearDef(y) < G.gearDef(x); });
      assert.deepEqual(ofKind(items, i, "broke"), gone.map(x => String(x.uid)).sort(), at + ": broke"); assert.deepEqual(ofKind(items, i, "wear"), worn.map(x => String(x.uid)).sort(), at + ": wore");
      items.filter(x => x.seat === i && x.k === "wear").forEach(x => { const now = q.gear.find(y => y.uid === x.uid); assert.equal(x.to, G.gearDef(now)); assert.ok(x.from > x.to); });
    }
    items.forEach(x => { if(x.k in n) n[x.k]++; if(x.k === "arrive" && (x.card.ty || []).includes("Token")) n.token++; });
  }
  assert.ok(n.arrive > 60 && n.leave > 50 && n.wear > 20 && n.broke > 20, "too little happened to prove anything: " + JSON.stringify(n));
  assert.ok(n.token > 40, "the drill games make tokens (test/helpers/uigames.js registers the card database): " + n.token);
});

test("a hidden card is a back and is never named; a blocker, a pitched card and the card being played are not told twice", {skip}, () => {
  let piles = 0;
  for(const g of games()) for(const st of g.steps) for(const viewer of [0, 1]){
    const hid = V.hiddenUids(st.next, viewer), a = st.action || {};
    for(const x of C.changes(st, viewer)){
      if(x.card) assert.ok(!hid.has(String(x.card.uid)), `${g.key}: seat ${viewer} is shown ${x.card.name} (${x.k})`);
      if(!/^(?:discard|banish|mill|soul)$/.test(x.k)) continue; piles++;
      const p = st.prev.sides[x.seat]; assert.ok(![].concat(p.blockH || [], p.blockG || []).includes(x.uid), "a blocker is not a discard"); assert.notEqual(String(a.uid), String(x.uid), "the card played is not a discard");
    }
  }
  assert.ok(piles > 5, "no card met a pile: " + piles);
  /* drawn, then discarded, in one step: a discard, not a card off the deck */
  let thrown = 0; for(const g of games()) for(const st of g.steps) for(const x of C.changes(st, 0)) if(x.zone === "deck" && x.card && require("../engine/announce.js").newShared(st.prev, st.next, 0).some(t => new RegExp("discard(?:s|ed)? " + x.card.name).test(t))){ thrown++; assert.equal(x.k, "discard", `${g.key}: ${x.card.name}`); }
  assert.ok(thrown > 2, "no card was drawn and discarded in one step: " + thrown);
});

test("face-down gear that wears, and a pile card nobody may look at, are told without a name", () => {
  const sd = o => ({hand: [], deck: [], board: [], gear: [], grave: [], banish: [], soul: [], intimidated: [], arsenal: null, pitch: [], blockH: [], blockG: [], counters: {}, ...o}), g = (def, o) => ({uid: 5, name: "Secret Plate", def, ty: ["Equipment"], ...o});
  const st = (a, b) => ({prev: {sides: [sd({}), sd(a)]}, next: {sides: [sd({}), sd(b)]}, action: null});
  const gear = st({gear: [g(2, {_faceDown: true})]}, {gear: [g(1, {_faceDown: true})]}), [foe] = C.changes(gear, 0), [own] = C.changes(gear, 1);
  assert.equal(foe.k, "wear"); assert.equal(foe.card, null, "the rival is told whose plate it is"); assert.equal(own.card.name, "Secret Plate", "its owner knows it");
  const c = {uid: 9, name: "Secret Card"}, [pile] = C.changes(st({hand: [c]}, {banish: [{...c, hidden: true}]}), 0); assert.equal(pile.k, "banish"); assert.equal(pile.card, null, "a face-down banished card is named");
});
test("a card that leaves in silence is given the feed's own reason, and one already named is not said again", {skip}, () => {
  const L = (name, ...lines) => C.whyOf(name, lines);
  assert.equal(L("Might", "Might crumbles at the top of the turn. It pays out as it goes."), "crumbles at the top of the turn. It pays out as it goes");
  assert.equal(L("Swabbie", "Swabbie takes 4 and goes down — face-down in the graveyard, so it will not be replayed."), "takes 4 and goes down");
  assert.equal(L("Gold", "Gravy Bones: Gold is destroyed — the cost is paid."), "is destroyed to pay the cost");
  assert.equal(L("Runechant", "Usurp — Viserai destroys a Runechant to pay for it, and Bloodfrenzy Gloomblade gets +2 power."), "is destroyed to pay the cost");
  assert.equal(L("Frostbite", "Frostbite bites — Saltwater Swell cost 2 more, and all 2 Frostbites shatter."), "bites — Saltwater Swell cost 2 more, and all 2 Frostbites shatter");
  assert.equal(L("Might", "Vigor crumbles at the top of the turn.", "Might, Agility: Kayo's next attack this turn will carry go again."), null, "another card's reason is not its own");
  let told = 0, left = 0;
  for(const g of games()) for(const st of g.steps){
    const ds = AV.beatsFor(st, 0, {names: g.names}), ch = ds.filter(d => d.kind === "change"), items = C.changes(st, 0);
    if(ds.some(d => d.kind === "ko")){ assert.equal(ch.length, 0, "a final blow stands alone"); continue; }
    assert.equal(ch.length, items.length ? 1 : 0, "one beat for the whole step"); if(!ch.length) continue;
    const i = ds.indexOf(ch[0]); assert.ok(ds.slice(i + 1).every(d => ["draw", "turn"].includes(d.kind)), "after what caused it, before the turn passes"); assert.ok(ds.slice(0, i).every(d => !["draw", "turn"].includes(d.kind)));
    const words = ds.map(d => (d.slab ? d.slab.label + " " + d.slab.line : "") + " " + (d.source || "")).join(" ").toUpperCase();
    items.filter(x => x.k === "leave").forEach(x => { left++; if(words.includes(x.card.name.toUpperCase()) || / AND MORE$/.test(words.trim())) told++; else assert.fail(`${g.key}: ${x.card.name} left and no word was said: ${words}`); });
    if(ch[0].slab) assert.ok(!/undefined|\bnull\b/.test(ch[0].slab.label + ch[0].slab.line), ch[0].slab.line);
  }
  assert.ok(left > 25 && told === left, `${told} of ${left} told`);
});

/* ---------- the pictures ---------- */
const card = (uid, name) => ({uid, name: name || "Card " + uid, img: "x"});
function draw(items, o = {}){
  const w = 393, h = 700, layer = TOY.mk("layer"), lay = AV.defaultLayout({w, h}), dropped = [], landed = [], life = [];
  const R = (k, a, b) => o.off && !/^(bout|life)$/.test(k) ? {x: -2000, y: -2000, w: 64, h: 90} : lay.rect(k, a, b);
  const env = {doc: TOY.doc, layer, size: {w, h}, viewer: 0, R, elOf: r => ({r}), onLife: d => life.push(d), land: d => landed.push(d), drop: x => { dropped.push(x); layer.removeChild(x.el); }, clone: c => { const el = TOY.mk("an-card"); el._c = c; layer.appendChild(el); return {el}; }};
  const d = o.d || {kind: "change", seat: 0, items}, b = C.beat(d, env);
  return {b, d, layer, dropped, landed, life, words: () => layer.children.flatMap(TOY.text), cls: c => TOY.all(layer).filter(e => e.classes.has(c))};
}
test("each change has its picture: gear cracks where it blocked and says its defence, a destroyed piece falls apart, a pile card says which pile", () => {
  const worn = draw([{k: "wear", seat: 1, uid: 5, card: card(5), from: 2, to: 1, at: 0}]);
  assert.deepEqual(worn.words(), ["2 \u2192 1 defense"]); assert.equal(worn.cls("cg-crack").length, 2); assert.ok(worn.cls("cg-crack").every(e => e.style.opacity !== "1"), "whole until the change itself");
  worn.b.contact(); assert.ok(worn.cls("cg-crack").every(e => e.style.opacity === "1"), "and cracked at it");
  assert.equal(worn.cls("half-a").length + worn.cls("half-b").length, 2);
  const w0 = AV.defaultLayout({w: 393, h: 700}).rect("wall", 1, 0); assert.equal(parseFloat(worn.cls("half-a")[0].style.left), w0.x, "where it stood in the wall");
  assert.deepEqual(draw([{k: "broke", seat: 0, uid: 5, card: card(5), from: 1, to: 0, at: -1}]).words(), ["Destroyed"]);
  for(const [k, word] of [["discard", "Discarded"], ["banish", "Banished"], ["mill", "Off the deck"], ["soul", "To the soul"], ["away", "Intimidated"], ["back", "Back to hand"]]){
    const x = draw([{k, seat: 0, uid: 9, card: k === "away" ? null : card(9), zone: k === "mill" ? "deck" : "hand"}]); assert.deepEqual(x.words(), [word]); assert.equal(x.b.parts[0].go, "card"); }
  assert.equal(draw([{k: "away", seat: 1, uid: 9, card: null, zone: "hand"}]).cls("an-card")[0]._c, null, "an intimidated card is a back");
  /* two pieces of gear side by side: neither word lies on the other */
  const two = draw([{k: "broke", seat: 1, uid: 5, card: card(5), from: 1, to: 0, at: 0}, {k: "wear", seat: 1, uid: 6, card: card(6), from: 1, to: 0, at: 1}]).cls("cg-tag").map(e => parseFloat(e.style.top)); assert.ok(Math.abs(two[0] - two[1]) >= 20, "the words are " + two);
});
test("J216: the word is read after its picture has gone: it holds to the end of the beat, stays a moment more, and never piles up", async () => {
  const wear = () => draw([{k: "wear", seat: 0, uid: 5, card: card(5), from: 2, to: 1, at: 0}]), a = wear();
  /* readable = fully there, from the end of its rise to the end of the beat, plus the part of STAY before it fades (ui/change.css `tagStay`: 60%) */
  for(const [k, o] of [["wear", {}], ["wear", {accel: true}], ["broke", {accel: true}], ["discard", {accel: true}]]){
    const x = draw([{k, seat: 0, uid: 5, card: card(5), from: 2, to: 1, at: -1, zone: "hand"}]), ph = D.plan(x.b, o).pop(), t = ph.items.find(i => i.role === "0t"), up = t.kf.find(f => f.opacity === 1);
    assert.equal(t.kf[t.kf.length - 1].opacity, 1, "it does not fade inside the beat"); const read = ph.len - t.at - up.offset * t.dur + 460 * .6; assert.ok(read >= 640, `${k} ${JSON.stringify(o)}: readable for ${Math.round(read)} ms`); }
  const css = fs.readFileSync(path.join(__dirname, "..", "ui", "change.css"), "utf8"); assert.ok(/\.cg-tag\.stay\{animation:tagStay 460ms/.test(css) && /@keyframes tagStay\{0%,60%\{opacity:1\}/.test(css));
  a.b.contact(); a.b.commit(); assert.deepEqual(a.layer.children.length, 0, "tapped away at once: nothing stays");
  const b = wear(); b.b.contact(); await new Promise(r => setTimeout(r, 230)); b.b.commit();
  assert.deepEqual(b.words(), ["2 \u2192 1 defense"], "the word stays, the pictures go"); assert.equal(b.cls("cg-crack").length, 0); assert.ok(b.cls("stay").length === 1);
  const c = wear(); c.b.contact(); assert.equal(b.layer.children.length, 0, "the next change sweeps the last one's word");
  await new Promise(r => setTimeout(r, 230)); c.b.commit(); assert.equal(c.layer.children.length, 1); await new Promise(r => setTimeout(r, 500)); assert.equal(c.layer.children.length, 0, "and it goes by itself");
});
test("J215: a picture beside YOUR piles stands inside your own half, below the seam where the cue says whose move it is", () => {
  const z = AV.defaultLayout({w: 393, h: 700}).rect("grave", 0);
  for(const k of ["broke", "wear", "discard", "banish"]){ const x = draw([{k, seat: 0, uid: 5, card: card(5), from: 1, to: 0, at: -1, zone: "hand"}]), e = TOY.all(x.layer).find(y => y.classes.has("an-card")); assert.ok(parseFloat(e.style.top) >= z.y, `${k}: ${e.style.top} above ${z.y}`); }
});
test("a permanent is found in its row by its uid, a stack by any of its copies; a beat never draws more than its share and leaves nothing behind", () => {
  const x = draw([{k: "arrive", seat: 0, uid: "tok7", card: card(7)}, {k: "leave", seat: 0, uid: 3, card: card(3), to: "banish", slot: 0}, {k: "tick", seat: 0, uid: 4, card: card(4), hurt: 0}]);
  const els = Object.values(x.b.els).filter(e => typeof e === "string");
  assert.ok(els.includes('.arenahit[data-perm~="tok7"]') && els.includes('[data-gone="3"] .half-a') && els.includes('[data-gone="3"] .half-b') && els.includes('.arenahit[data-perm~="4"]'), els.join("  "));
  assert.equal(x.b.parts.find(p => p.go === "leave").to, "banish");
  const many = draw(Array.from({length: 14}, (_, i) => ({k: i % 2 ? "discard" : "wear", seat: i % 3 ? 1 : 0, uid: i, card: card(i), from: 2, to: 1, at: -1, zone: "hand"})));
  assert.ok(many.b.parts.length <= C.MAX, many.b.parts.length + " at once"); many.b.commit(); assert.equal(many.layer.children.length, 0, "pieces left on the table (a beat that never played leaves no word)"); assert.equal(many.landed.length, 1);
  /* a board page over the table: the beat still runs and ends */
  const off = draw([{k: "wear", seat: 0, uid: 1, card: card(1), from: 1, to: 0, at: 0}, {k: "discard", seat: 0, uid: 2, card: card(2), zone: "hand"}], {off: true}); D.plan(off.b); off.b.commit(); assert.equal(off.layer.children.length, 0);
});
test("every role a planned beat moves has an element, and only transform and opacity move", () => {
  const items = ["wear", "broke", "leave", "discard", "banish", "arrive", "tick", "back"].map((k, i) => ({k, seat: i % 2, uid: i, card: card(i), from: 2, to: k === "leave" ? "hand" : 1, at: i < 2 ? i : -1, zone: "hand", slot: 0}));
  for(const o of [{}, {rm: true}, {skipping: true}, {accel: true}]){
    const x = draw(items), its = D.plan(x.b, o).flatMap(p => p.items);
    assert.ok(its.length >= 8, "nothing moves: " + JSON.stringify(o));
    its.forEach(it => { assert.ok(x.b.els[it.role], "no element for " + it.role); assert.ok(it.kf.length > 1); it.kf.forEach(k => Object.keys(k).forEach(p => assert.ok(["transform", "opacity", "offset"].includes(p), p))); });
    if(o.rm) its.forEach(it => assert.ok(it.kf.every(k => !k.transform), "reduced motion moved " + it.role));
  }
});
test("behind a queue the news hurries: no picture of a change makes a waiting table wait its full length", () => {
  for(const k of ["arrive", "leave", "wear", "broke", "discard", "tick"]){
    const x = draw([{k, seat: 0, uid: 1, card: card(1), from: 2, to: k === "leave" ? "grave" : 1, at: -1, zone: "hand", slot: 0}]), len = o => D.plan(x.b, o).reduce((n, p) => n + p.len, 0);
    assert.ok(len({}) <= 1100, k + " takes " + len({})); assert.ok(len({accel: true}) <= len({}) * .7, `${k}: ${len({accel: true})} of ${len({})}`);
  }
});
test("life gained is green, flies into the life total, and the total rises as it lands and not before", () => {
  const x = draw(null, {d: {kind: "lifegain", side: 1, n: 3, from: .5, to: .65}}); assert.deepEqual(x.words(), ["+3"]); assert.equal(x.cls("gain").length, 2);
  const ps = D.plan(x.b); assert.deepEqual(ps.map(p => p.hook).filter(Boolean), ["contact", "land"]); assert.ok(ps[0].len + ps[1].len >= 600, "long enough to read");
  assert.equal(x.life.length, 0); x.b.land(x.b); assert.equal(x.life.length, 1); x.b.commit(); assert.equal(x.layer.children.length, 0);
});

/* ---------- the slots that wait ---------- */
test("a card that arrived waits for its beat, one that left keeps its place until its own, and neither outlives it", () => {
  const h = AR.held(1), d1 = {kind: "change", items: [{k: "arrive", seat: 1, uid: 7, card: card(7)}]}, d2 = {kind: "change", items: [{k: "leave", seat: 0, uid: 3, card: card(3), slot: 2, to: "grave"}, {k: "wear", seat: 0, uid: 1}]};
  assert.equal(h.hear([{kind: "play"}]), false); assert.equal(h.hear([d1, d2]), true);
  assert.ok(h.waits([7]) && !h.waits([8]) && !h.waits([7, 8]), "a stack that already stands does not vanish because one more joined it");
  assert.deepEqual(h.gone("opp").map(g => [g.uid, g.slot]), [[3, 2]]); assert.deepEqual(h.gone("you"), []);
  h.land(d1); assert.ok(!h.waits([7])); assert.equal(h.gone("opp").length, 1); h.land(d2); assert.equal(h.gone("opp").length, 0);
  /* here and gone again before its first beat: it is seen where it stood, not hidden twice */
  h.hear([d1]); h.hear([{kind: "change", items: [{k: "leave", seat: 1, uid: 7, card: card(7), slot: 0}]}]); assert.ok(!h.waits([7])); assert.equal(h.gone("you").length, 1);
  const css = require("fs").readFileSync(require("path").join(__dirname, "../ui/change.css"), "utf8");
  assert.match(css, /\.arenahit\.coming\{opacity:0;animation:comeIn 200ms 6s linear forwards\}/, "a waiting card shows by itself if its beat never comes");
});
test("a card that left waits at the head of its own fan; the only one of its kind waits where it stood (J564)", () => {
  const x = (uid, name, at, ally) => ({uid, k: ally ? "ally:" + uid : name, at, ally: !!ally, n: 1, card: {name}}), gone = (uid, name, slot) => ({uid, slot, card: {name}});
  const say = (perms, g) => AR.groupsOf(perms, g).map(q => [...q.gone.map(o => "-" + o.uid), ...q.xs.map(p => p.uid)].join(" "));
  const row = [x(1, "Runechant", 0), x(4, "Runechant", 3), x(2, "Sigil", 1), x(3, "Swabbie", 2, true)];
  assert.deepEqual(say(row, []), ["1 4", "2", "3"]); assert.deepEqual(say(row, [gone(9, "Runechant", 0)]), ["-9 1 4", "2", "3"]);
  assert.deepEqual(say(row, [gone(9, "Malefic Incantation", 1)]), ["1 4", "-9", "2", "3"]); assert.deepEqual(say(row, [gone(9, "Malefic Incantation", 4)]), ["1 4", "2", "3", "-9"]);
  assert.deepEqual(say(row, [gone(9, "Swabbie", 2)]), ["1 4", "2", "-9", "3"], "an ally never joins another"); assert.deepEqual(say([], [gone(9, "Sigil", 0)]), ["-9"]);
  assert.deepEqual(AR.groupsOf(row, []).flatMap(q => q.xs.map(p => p.i)), [0, 1, 2, 3], "each keeps its number in the row");
});
test("a frozen card wears ice in the hand rail and on both boards", () => {
  const src = f => require("fs").readFileSync(require("path").join(__dirname, "../ui", f), "utf8");
  assert.match(src("card.js"), /ice = c\._frozenBy != null/); assert.match(src("mat.js"), /ice: sd\.arsenal\._frozenBy != null/); assert.match(src("mat.js"), /ice=\$\{c\.ice\}/);
});
