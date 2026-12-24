/* V8, THE END OF A GAME (ui/result.js, ui/pad.js's life line, ui/review.js's sizes; v9.12). The boxes and the light are held in a real
   browser by tools/ui-result-drive.js; here is the pure half, and the wiring no picture shows. */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const src = f => fs.readFileSync(path.join(__dirname, "..", "ui", f), "utf8"), css = f => src(f).replace(/\/\*[\s\S]*?\*\//g, "");
const RES = require("../ui/result.js"), PAD = require("../ui/pad.js"), RV = require("../ui/review.js"), DIR = require("../ui/director.js");

const pad = (a, b, turn) => { const p = PAD.empty([20, 20]); p.turn = turn; [a, b].forEach((es, i) => { let t = 20; es.forEach(([n, d, source]) => { t += d; p.seats[i].push({turn: n, delta: d, total: t, source: source || "x"}); }); }); return p; };

test("the face behind the word is the one the light belongs to: yours when you win, theirs when you fall, both in a draw", () => {
  const h = ["fai", "viserai"];
  assert.deepEqual(RES.skyFaces("win", h), [["me", "fai"]]);
  assert.deepEqual(RES.skyFaces("fell", h), [["foe", "viserai"]]);
  assert.deepEqual(RES.skyFaces("draw", h), [["foe", "viserai"], ["me", "fai"]]);
  for(const k of ["win", "fell", "draw"]) assert.deepEqual(RES.skyFaces(k, null), [], "an unknown hero draws no face, and no crash");
});
test("the life line: a step per change at its own turn, left to right, and it ends on the pad's totals", () => {
  const p = pad([[2, -4], [6, -10], [6, 1]], [[3, -3], [5, -17, "Overpower"]], 8), L = PAD.lifeLine(p, 8);
  assert.equal(L.top, 20); assert.equal(L.turns, 8);
  L.seats.forEach((pts, i) => {
    assert.deepEqual(pts[0], {x: 0, y: 0}, "both start full");
    assert.equal(pts.length, 2 + 2 * p.seats[i].length);
    pts.forEach((q, j) => { assert.ok(q.x >= 0 && q.x <= 1 && q.y >= 0 && q.y <= 1, JSON.stringify(q)); if(j) assert.ok(q.x >= pts[j - 1].x, "time runs one way"); });
    const last = pts[pts.length - 1]; assert.equal(last.x, 1); assert.ok(Math.abs(last.y - (1 - PAD.finals(p)[i] / 20)) < 1e-9, "seat " + i + " ends where the pad does");
  });
  const t6 = L.seats[0].filter(q => q.x > 5 / 8 && q.x < 6 / 8); assert.equal(new Set(t6.map(q => q.x)).size, 2, "two changes in one turn do not sit on one another");
  assert.equal(L.hit.seat, 1); assert.ok(L.hit.x > 4 / 8 && L.hit.x < 5 / 8, "the ring stands on the biggest hit, in its turn");
});
test("the life line holds at the edges: nobody touched, life above the start, a total below zero", () => {
  const a = PAD.lifeLine(PAD.empty([20, 20]), 1); assert.equal(a.hit, null); assert.deepEqual(a.seats[0], [{x: 0, y: 0}, {x: 1, y: 0}]);
  const up = PAD.lifeLine(pad([[2, 3]], [], 3), 3); assert.equal(up.top, 23); assert.equal(up.seats[0][up.seats[0].length - 1].y, 0);
  const dn = PAD.lifeLine(pad([[2, -26]], [], 3), 3); assert.equal(dn.seats[0][dn.seats[0].length - 1].y, 1, "drawn at the floor, never under it");
});
test("a draw is not a win for the other side: the paper's own words", () => {
  const was = [globalThis.htmPreact, globalThis.self]; let out = ""; globalThis.self = globalThis;
  const flat = v => v == null || v === false ? "" : Array.isArray(v) ? v.map(flat).join("") : String(v);
  globalThis.htmPreact = {html: (st, ...v) => st.reduce((o, x, i) => o + x + (i < v.length ? flat(typeof v[i] === "function" ? "" : v[i]) : ""), ""), useRef: () => ({}), useEffect: () => {}, useState: x => [x, () => {}]};
  try { const say = w => { delete require.cache[require.resolve("../ui/pad.js")]; return require("../ui/pad.js").Paper({pad: PAD.empty([20, 20]), names: ["You", "Viserai"], first: 0, turn: 30, result: true, winner: w}); };
    out = say(null); assert.match(out, /A draw/); assert.doesNotMatch(out, /Viserai won|You won/); assert.match(say(1), /Viserai won/); assert.match(say(0), /You won/);
  } finally { [globalThis.htmPreact, globalThis.self] = was; delete require.cache[require.resolve("../ui/pad.js")]; }
});
test("how big a turn was: said by the lead, and only a decided game is a turning point (J185)", () => {
  const w = c => RV.swingOf(c).w;
  assert.deepEqual([null, {gap: 0}, {gap: .4}, {gap: 1.49}, {gap: 1.5}, {gap: 2.9}, {gap: 3}, {gap: 60}, {gap: 501, over: "win"}, {gap: 501, over: "lose"}].map(w), [1, 1, 1, 1, 2, 2, 3, 3, 4, 4]);
  assert.equal(RV.swingOf(null).word, null, "a choice the Coach never priced is not called close"); assert.equal(RV.swingOf({gap: 0}).word, "Close call");
  assert.equal(new Set([.1, 2, 4].map(g => RV.swingOf({gap: g}).word)).size, 3); for(const g of [.1, 2, 4]) assert.doesNotMatch(RV.swingOf({gap: g}).word, /\d/, "words, never the coach's number");
});
test("the price in parts and the price in a sentence are one reading", () => {
  const c = {gap: 3, at: "turn", d: {dealt: 3, taken: 2, cards: -1, board: 0}}, b = RV.costBits(c), s = RV.costWords(c);
  assert.ok(b.good.length && b.bad.length); for(const x of [...b.good, ...b.bad]) assert.ok(s.includes(x), x + " / " + s);
  assert.ok(s.indexOf(b.good[0]) < s.indexOf(b.bad[0])); assert.equal(RV.costBits({gap: 0}), null); assert.equal(RV.costBits(null), null);
  const o = RV.costBits({gap: 500, over: "lose"}); assert.ok(o.over && !o.good.length && !o.bad.length);
});
test("a reviewed move finds its card's picture on your own side, wherever it lies, and draws none it cannot find", () => {
  const card = (uid, name) => ({uid, name, img: "u/" + name}), g = {sides: [{hand: [card(5, "Snatch")], arsenal: card(7, "Sink Below"), weapons: [{uid: 9, card: card(9, "Harmonized Kodachi")}]}, {hand: [card(11, "Hidden Card")]}]};
  assert.equal(RV.cardOf(g, {t: "play", uid: 5}).name, "Snatch"); assert.equal(RV.cardOf(g, {t: "play", uid: 7}).name, "Sink Below"); assert.equal(RV.cardOf(g, {uid: 9}).name, "Harmonized Kodachi");
  for(const a of [null, {t: "pass"}, {uid: 11}, {uid: 99}]) assert.equal(RV.cardOf(g, a), null, "the foe's hand is never searched: " + JSON.stringify(a));
});
test("the KO's picture arrives with the dawn, never on the blow, and the sheet is a new page", () => {
  const s = src("result.js");
  /* the director keeps the KO's last frame ON the node: a sheet that reused it stood in the KO's half light */
  assert.match(s, /key="ko" data-b="result-ko"/); assert.match(s, /key="pad" data-b="result-pad"/);
  assert.match(s, /sky: sky\.current/); assert.match(src("director.js").slice(src("director.js").indexOf("KINDS.ko =")), /it\("sky", hs \+ c\.d\(120\)/);
  assert.match(src("circuit-play.js"), /resultKit[\s\S]*?\.Sprite\}\/>/, "the plate brings its own icons: its page never opened the Circuit's");
});
test("the sky is the verdict's ground: opaque, over the table, under the word", () => {
  const c = css("result.css"), z = s => +/z-index:(\d+)/.exec(new RegExp("\\n" + s.replace(/\./g, "\\.") + "\\{([^}]*)\\}").exec(c)[1])[1];
  assert.ok(z(".stage.fl .f7 .sky") < z(".stage.fl .f7 .word"), "the word stands on the sky");
  assert.match(/\n\.stage\.fl \.f7 \.sky\{([^}]*)\}/.exec(c)[1], /background:#[0-9a-f]{6}/i, "no hand shows through it");
});
