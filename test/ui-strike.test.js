/* ============================================================
   ui-strike.test.js — FOLLOW THE NUMBER (ui/strike.js, V3, the visual chapter; docs/crescendo/MOTION.md 3.9, 3.9b, 3.10, 3.18a)

   The promise is that a person new to the game can tell, from one still, what became of an attack: it hit, it was fully blocked, it was
   prevented, or it won the game. So what is asserted is the PICTURES each outcome puts up (and that no other outcome puts up the same ones),
   where they stand, how large, and that nothing is left on the table afterwards. The words and numbers are held to the ENGINE's, over the same
   whole self-played games the announcer's drills use: a drawing that says 6 when 4 was dealt would be a worse teacher than no drawing.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../ui/strike.js");
const D = require("../ui/director.js");
const AV = require("../ui/announce-view.js");
const V = require("../engine/view.js");
const TOY = require("./helpers/toydom.js");

const card = (uid, name) => ({uid, name: name || "Card " + uid, img: "x"});
const has = (e, c) => e.classes.has(c);

/* one descriptor through ui/strike.js alone, on a page that is `w` by `h`: the beat, and what stands on the layer */
function draw(d, o = {}){
  const w = o.w || 393, h = o.h || 700, layer = TOY.mk("layer"), lay = AV.defaultLayout({w, h}), dropped = [], life = [];
  const R = (k, a, b) => o.off && /^(chain|wall|hand)$/.test(k) ? {x: -2000, y: -2000, w: 64, h: 90} : lay.rect(k, a, b);
  const env = {doc: TOY.doc, layer, size: {w, h}, viewer: 0, R, elOf: role => ({role}), onLife: (x, bb) => life.push(bb.dmg), land(){}, drop: x => dropped.push(x),
    clone: c => { const el = TOY.mk("an-card"); layer.appendChild(el); return {card: c, el}; }};
  const b = S.beat(d, env);
  return {b, layer, life, dropped, w, h, sk: () => layer.children.filter(e => has(e, "sk")), pic: c => layer.children.filter(e => has(e, c)), words: () => layer.children.flatMap(TOY.text)};
}
const ATK = card(1, "Head Jab"), WALL = [card(2), card(3)];
const HIT = (dmg, side, more) => ({kind: "hit", side, dmg, from: 1, to: .8, attacker: ATK, wall: [], ...more});
const BLOCK = more => ({kind: "tell", seat: 1, attacker: ATK, wall: WALL, power: 5, stopped: 6, ...more});
const PREV = more => ({kind: "prevent", side: 0, attacker: ATK, wall: [], power: 4, stopped: 0, ...more});
const KO = (side, more) => ({kind: "ko", side, winner: 1 - side, dmg: 6, from: .3, to: 0, attacker: ATK, wall: [], ...more});

test("each outcome has a picture no other outcome has, and says its number", () => {
  const hit = draw(HIT(4, 1)), blk = draw(BLOCK()), prv = draw(PREV()), ko = draw(KO(1));
  assert.deepEqual([hit, blk, prv, ko].map(x => x.b.kind), ["hit", "deflect", "prevent", "lethal"]);
  const sig = x => ["sk-shield", "sk-ring", "sk-slash", "sk-word"].map(c => x.pic(c).length).join();
  assert.deepEqual([hit, blk, prv, ko].map(sig), ["0,0,2,0", "1,0,0,1", "0,1,0,1", "0,0,2,1"]);
  assert.deepEqual(hit.words(), ["\u22124"]);
  /* a full block: the attack's own number twice (its two halves), and the wall's on the shield */
  assert.deepEqual(blk.words().map(String).sort(), ["5", "5", "6", "Blocked"]);
  assert.ok(blk.pic("h1").length === 1 && blk.pic("h2").length === 1, "the number is in two halves");
  assert.deepEqual(prv.words().map(String).sort(), ["4", "Prevented"]);
  assert.deepEqual(ko.words(), ["\u22126", "Lethal"]);
  /* the number is on the table the whole time it takes to read it */
  assert.ok(ko.pic("dawn").length && !hit.pic("dawn").length, "only the lethal blow is told in gold");
});

test("a hit is sized by its damage: it grows with each point, stops growing before it leaves a phone, and is smaller on a short one", () => {
  const at = (n, h) => parseInt(draw(HIT(n, 1), {h}).pic("sk-num")[0].style.fontSize, 10);
  const run = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => at(n, 700));
  run.slice(1).forEach((x, i) => assert.ok(x > run[i], `${i + 2} is not larger than ${i + 1}: ${run}`));
  assert.ok(run[8] >= run[0] * 1.8, "a 9 is nearly twice a 1: " + run);
  assert.equal(at(12, 700), at(40, 700), "and there is a ceiling");
  assert.ok(at(40, 700) < 393 / 2, "two digits still fit a phone");
  assert.ok(at(9, 390) < at(9, 700) && at(1, 390) >= 44, "a short table's number is smaller, and still the largest thing on it");
  assert.ok(S.size(10, 700) * 1.3 > S.size(40, 700), "the lethal blow is larger than any hit");
  assert.deepEqual([1, 2, 3, 6, 7, 20].map(S.tier), [1, 1, 2, 2, 3, 3], "the three weights are the hit-stop's");
  assert.deepEqual([1, 2, 3, 6, 7, 20].map(n => ["hit1", "hit3", "hit7"][S.tier(n) - 1]), [1, 2, 3, 6, 7, 20].map(D.hitCue));
});

test("it lands on the victim's side, flies to the victim's life total, and only your own wound reddens the edge of the page", () => {
  for(const side of [0, 1]){
    const x = draw(HIT(5, side)), P = x.b.pose;
    assert.ok(side === 0 ? P.at.x < x.w / 2 : P.at.x > x.w / 2, "side " + side + " at " + P.at.x);
    assert.ok(side === 0 ? P.life.x < x.w / 2 : P.life.x > x.w / 2, "the life total is the victim's");
    assert.equal(x.pic("sk-edge").length, side === 0 ? 1 : 0);
    /* the attack leans the way it is going */
    assert.ok(side === 0 ? P.go.x < 0 && P.go.r < 0 : P.go.x > 0 && P.go.r > 0);
  }
  for(const h of [390, 548, 700]) for(const d of [HIT(1, 0), HIT(9, 1), BLOCK(), PREV(), KO(0)]){
    const x = draw(d, {h, w: 375});
    for(const k of ["at", "shield", "word"]) if(x.b.pose[k]) assert.ok(x.b.pose[k].x > 0 && x.b.pose[k].x < 375 && x.b.pose[k].y > 0 && x.b.pose[k].y < h, `${x.b.kind} ${k} at ${JSON.stringify(x.b.pose[k])} on 375x${h}`);
  }
  /* yours is a fall (red), theirs a win (gold); both are the same blow */
  assert.ok(!has(draw(KO(0)).pic("sk-edge")[0], "dawn") && has(draw(KO(1)).pic("sk-edge")[0], "dawn"));
});

test("damage with no attack behind it has a number and no slash, and the card on the chain stands still", () => {
  const x = draw(HIT(2, 1, {attacker: null}));
  assert.equal(x.pic("sk-slash").length, 0); assert.equal(x.b.els.attacker, undefined); assert.equal(x.b.pose.go, undefined);
  assert.deepEqual(x.words(), ["\u22122"]);
  assert.ok(!D.plan(x.b).some(p => p.items.some(i => i.role === "attacker" || i.role === "slash")));
});

test("everything put up is taken down, and a wall is never more than four cards", () => {
  for(const d of [HIT(4, 1, {wall: WALL}), HIT(9, 0), BLOCK(), PREV(), KO(0), KO(1)]){
    const x = draw(d); assert.ok(x.sk().length > 0);
    x.b.commit();
    assert.equal(x.sk().length, 0, x.b.kind + " left " + x.sk().map(e => e.className));
    assert.equal(x.dropped.length, (d.wall || []).length, "the copies of the blockers go back");
    x.b.commit();   /* a beat may be flushed twice; the second time finds nothing */
  }
  const many = draw(BLOCK({wall: [2, 3, 4, 5, 6, 7].map(n => card(n))}));
  assert.equal(many.pic("sk-wall").length, 4);
  assert.deepEqual(["w0", "w3", "w4"].map(k => !!many.b.els[k]), [true, true, false]);
});

test("a board page open over the table: the blow is still told, with no copies of cards that are not on it", () => {
  const x = draw(BLOCK(), {off: true}), P = x.b.pose;
  assert.equal(x.pic("sk-wall").length, 0); assert.equal(x.b.els.attacker, undefined);
  for(const k of ["at", "shield", "word"]) assert.ok(P[k].x > 0 && P[k].x < x.w && P[k].y > 0 && P[k].y < x.h, k + " " + JSON.stringify(P[k]));
});

/* ---- the plans, through the real director ---- */
const roles = (b, o) => D.plan(b, o).map(p => p.items.map(i => i.role));
test("the number stands long enough to read at every speed, and the life total waits for it", () => {
  for(const speed of ["quick", "normal", "slow"]) for(const n of [1, 4, 9]){
    const p = D.plan(draw(HIT(n, 1)).b, {speed}), stands = p[1].len;
    assert.ok(stands >= 250, `${n} at ${speed} stands ${stands} ms`);
    assert.equal(p[3].hook, "land"); assert.ok(p[3].items.some(i => i.role === "ghost"), "the bar drains when it lands");
    assert.ok(!p.slice(0, 3).some(q => q.items.some(i => i.role === "ghost" || i.role === "flash")), "and not before");
  }
  for(const speed of ["quick", "normal", "slow"]) for(const d of [BLOCK(), PREV(), KO(1)]){
    const b = draw(d).b, p = D.plan(b, {speed}), up = p.slice(1).reduce((a, q) => a + q.len, 0);
    assert.ok(up >= 450, `${b.kind} at ${speed} is up ${up} ms`);
  }
});

test("a full block and a prevented hit are not hits: no hit sound, no shake, and the wall that held is still standing at the end", () => {
  for(const d of [BLOCK(), PREV()]){
    const p = D.plan(draw(d).b), cues = p.flatMap(q => q.cues.map(c => c.n || c.name || c[1] || JSON.stringify(c)));
    assert.ok(!roles(draw(d).b).flat().includes("world"), d.kind + " shakes the table");
    assert.ok(!cues.some(c => /hit/.test(c)), String(cues));
  }
  const wall = D.plan(draw(BLOCK()).b)[1].items.filter(i => /^w\d$/.test(i.role));
  assert.equal(wall.length, 2); wall.forEach(i => assert.ok(i.kf.every(f => f.opacity === undefined), "the wall holds"));
  /* and one it went through is thrown aside */
  const gone = D.plan(draw(HIT(2, 1, {wall: WALL})).b)[1].items.filter(i => /^w\d$/.test(i.role));
  assert.equal(gone.length, 2); gone.forEach(i => assert.equal(i.kf[i.kf.length - 1].opacity, 0));
});

test("hits that joined while they waited are one number, the sum, at the sum's size", () => {
  const a = draw(HIT(2, 1)), b = {...draw(HIT(3, 1)).b, dmg: 3, to: .6};
  const K = S.kinds({}), n = a.pic("sk-num")[0], was = parseInt(n.style.fontSize, 10);
  assert.equal(K.hit.merge(a.b, {side: 0, dmg: 1}), false, "never across the table");
  assert.equal(K.hit.merge(a.b, b), true);
  a.b.contact(a.b); a.b.land(a.b);
  assert.equal(n.textContent, "\u22125"); assert.ok(parseInt(n.style.fontSize, 10) > was); assert.equal(a.b.to, .6);
  assert.deepEqual(a.life, [5], "the life total is let go by all of it at once");
});

/* ---- over whole games: the drawing says what the engine did ---- */
const G = require("./helpers/uigames.js");
test("over whole games, from both seats: the numbers drawn are the engine's, and the wall is only cards this seat may see", {skip: G.skip}, () => {
  const seen = {hit: 0, wall: 0, deflect: 0, ko: 0, prevent: 0, sum: 0, plain: 0};
  for(const g of G.games()) for(const viewer of [0, 1]) for(const st of g.steps){
    const prev = st.prev, next = st.next, hid = V.hiddenUids(prev, viewer);
    for(const d of AV.beatsFor(st, viewer, {names: g.names})){
      if(!["hit", "ko", "prevent", "tell"].includes(d.kind)) continue;
      const victim = d.side != null ? d.side : d.seat, sd = prev.sides[victim], blk = new Set([...(sd.blockH || []), ...(sd.blockG || [])]);
      (d.wall || []).forEach(c => { assert.ok(!hid.has(String(c.uid)), c.name + " is hidden from seat " + viewer); assert.ok(blk.has(c.uid), c.name + " did not defend"); seen.wall++; });
      if(d.dmg){ assert.equal(prev.sides[victim].hp - next.sides[victim].hp >= d.dmg, true, `${d.dmg} drawn, ${prev.sides[victim].hp} to ${next.sides[victim].hp}`); seen[d.kind]++; }
      if(d.kind === "tell" && d.stopped){ assert.ok(d.stopped >= d.power, `${d.power} was not stopped by ${d.stopped}`); assert.equal(prev.sides[victim].hp, next.sides[victim].hp); assert.ok(d.wall.length || (sd.blockRx || []).length, "something stopped it (a defence reaction has gone to the graveyard: the shield stands for it)"); seen.deflect++; }
      /* the number is the life that moved. It is the power less the wall unless something was prevented or the hit's own text dealt more */
      if(d.kind === "hit" && d.attacker && next.pend){ seen.sum++; if(d.dmg === Math.max(0, d.power - d.stopped)) seen.plain++; }
      if(d.kind === "prevent") seen.prevent++;
    }
  }
  assert.ok(seen.plain > 80 && seen.plain >= seen.sum * .9, `the power less the wall in ${seen.plain} of ${seen.sum}`);
  assert.ok(seen.hit > 40 && seen.wall > 40 && seen.deflect > 10 && seen.ko >= 5, JSON.stringify(seen));
});

test("a blocker the view layer withholds is never copied onto the table, whatever the lists say", {skip: G.skip}, () => {
  /* a declared defender is public today (engine/view.js), so no real game reaches this: the view layer is told to hide one */
  const g = G.games()[0], real = V.hiddenUids;
  const st = g.steps.find(s => AV.beatsFor(s, 0, {names: g.names}).some(d => d.wall && d.wall.length > 1)), wall = () => AV.beatsFor(st, 0, {names: g.names}).find(d => d.wall).wall.map(c => c.uid);
  const was = wall();
  try { V.hiddenUids = () => new Set([String(was[0])]); assert.deepEqual(wall(), was.slice(1)); } finally { V.hiddenUids = real; }
  assert.deepEqual(wall(), was);
});
