/* THE WHOLE TABLE (v9.97, ui/pager.js WHOLE, ui/wide.css, ui/layout.js, ui/card.js): in a window wide enough the three pages stand side by side. The pure and
   fakeable halves; tools/ui-desktop-drive.js is the page. Every rule was sabotaged once when written and seen to fail. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const P = require("../ui/pager.js"), Layout = require("../ui/layout.js"), CSS = fs.readFileSync(path.join(__dirname, "..", "ui", "wide.css"), "utf8");

/* the track's three pages, a window, and the query the browser would answer */
function rig(wide){
  const L = {}, said = [], page = id => { const a = {}; return {id, a, hasAttribute: k => k in a, setAttribute: (k, v) => { a[k] = v; }, removeAttribute: k => { delete a[k]; }}; };
  const tr = {style: {transform: "", setProperty(){}}, children: P.PAGES.map(page)}, el = {clientWidth: 1440, firstElementChild: tr, addEventListener: (n, f) => { L[n] = f; }, removeEventListener: n => { delete L[n]; }, setPointerCapture(){}, releasePointerCapture(){}};
  const mq = {matches: wide, asked: null, addEventListener: (n, f) => { mq.on = f; }, removeEventListener: () => { mq.on = null; }};
  const R = {document: {documentElement: {}}, getComputedStyle: () => ({getPropertyValue: () => "0ms", transform: "none"}), DOMMatrix: class { constructor(){ this.m41 = 0; } }, addEventListener: (n, f) => { L["win:" + n] = f; }, removeEventListener(){},
    matchMedia: q => { if(/1180/.test(q)){ mq.asked = q; return mq; } return {matches: false}; }, performance: {now: () => 0}, setTimeout, clearTimeout};
  const pg = P.makePager({root: R, onPage: id => said.push(id), off: () => false}); pg.ref(el);
  return {pg, tr, mq, said, shut: () => tr.children.filter(c => "inert" in c.a).map(c => c.id), lit: () => tr.children.filter(c => "data-on" in c.a).map(c => c.id), drag(dx){ const e = (type, x) => ({type, pointerId: 1, pointerType: "touch", button: 0, clientX: x, clientY: 300, timeStamp: 0, target: {closest: () => null}, preventDefault(){}, stopPropagation(){}});
      L.pointerdown(e("pointerdown", 400)); for(let k = 1; k <= 8; k++) (L["win:pointermove"] || L.pointermove)(e("pointermove", 400 + dx * k / 8)); return tr.style.transform; }, key: k => L["win:keydown"]({key: k, target: {tagName: "DIV"}, preventDefault(){}}), turn: v => { mq.matches = v; mq.on(); }};
}

test("the sheet and the pager read one line: the same two lengths, and nothing else says what a whole table is", () => {
  const lines = CSS.match(/@media \(min-width:1180px\) and \(min-height:\d+px\)/g);
  assert.ok(lines.includes("@media " + P.WHOLE), lines.join()); assert.ok(lines.every(l => +/height:(\d+)/.exec(l)[1] >= 600), "a taller window adds to it, a shorter one has none of it");
  const r = rig(true); assert.strictEqual(r.mq.asked, P.WHOLE);
});

test("three boards: every page is open to the eye, the finger and the Tab key, and nothing turns", () => {
  const r = rig(true); assert.strictEqual(r.pg.whole(), true); assert.deepStrictEqual(r.shut(), []);
  r.pg.go("opp", "portrait"); r.key("ArrowRight"); r.key("ArrowLeft");
  assert.strictEqual(r.pg.g.page, "table"); assert.deepStrictEqual(r.said, []); assert.strictEqual(r.tr.style.transform, "");
  assert.strictEqual(r.drag(300), "", "a finger drawn across a tablet moves nothing"); assert.notStrictEqual(rig(false).drag(300), "", "where a phone's page follows it");
});

test("a narrow window is the phone's: one page shows and the two beside it are shut", () => {
  const r = rig(false); assert.strictEqual(r.pg.whole(), false); assert.deepStrictEqual(r.shut(), ["you", "opp"].map(x => r.tr.children.find(c => c.id === x).id));
  r.key("ArrowRight"); assert.strictEqual(r.pg.g.page, "opp");
});

test("the window crosses the line with a board page open: the table is home, the boards open, and back again they shut", () => {
  const r = rig(false); r.pg.go("opp", "portrait"); assert.strictEqual(r.pg.g.page, "opp");
  r.turn(true); assert.strictEqual(r.pg.g.page, "table"); assert.deepStrictEqual(r.lit(), P.PAGES, "and all three are drawn as the page that shows"); assert.deepStrictEqual(r.shut(), []); assert.strictEqual(r.said[r.said.length - 1], "table", "the page and the phone's Back are told"); assert.strictEqual(r.tr.style.transform, "");
  r.turn(false); assert.deepStrictEqual(r.shut(), ["you", "opp"]); assert.strictEqual(r.pg.g.page, "table");
  r.pg.dispose(); assert.strictEqual(r.mq.on, null);
});

/* ---- where a card flies to, and how far from the gutter the hand begins ---- */
function table(whole, boxes, tokens){
  const el = b => ({getBoundingClientRect: () => ({left: b[0], top: b[1], width: b[2], height: b[3], right: b[0] + b[2], bottom: b[1] + b[3]}), offsetLeft: b[4] || 0, clientWidth: b[2]});
  const stage = Object.assign(el([0, 0, 1440, 900]), {querySelector: s => boxes[s] ? el(boxes[s]) : null, appendChild(){ stage.kids++; }, kids: 0});
  const file = require.resolve("../ui/layout.js"), kept = require.cache[file], was = globalThis.self; delete require.cache[file]; globalThis.self = globalThis; const Fresh = require(file); require.cache[file] = kept;
  if(was === undefined) delete globalThis.self; else globalThis.self = was;
  const L = Fresh.create(() => stage, 0, new Map()); if(whole != null) L.whole = () => whole; L.stage = stage;
  return {L, stage, with: f => { const had = [globalThis.getComputedStyle, globalThis.document]; globalThis.getComputedStyle = () => ({getPropertyValue: n => tokens && tokens[n] || ""});
    globalThis.document = {createElement: () => ({style: {}, getBoundingClientRect: () => ({width: 275}), remove(){ stage.kids--; }})}; try { return f(); } finally { globalThis.getComputedStyle = had[0]; if(had[1]) globalThis.document = had[1]; else delete globalThis.document; } }};
}

test("with the boards in sight a card goes to its own place on them, upright in the middle of a cell that lies on its side; on a phone it goes where it did", () => {
  const B = {'[data-b="mat-you-gy"]': [200, 800, 100, 72], '[data-b="mat-opp-deck"]': [1220, 150, 100, 72]};
  const w = table(true, B), n = table(false, B), x = table(null, B);
  w.with(() => { assert.deepStrictEqual(w.L.rect("grave", 0), {x: 214, y: 786, w: 72, h: 100}); assert.deepStrictEqual(w.L.rect("deck", 1), {x: 1234, y: 136, w: 72, h: 100});
    assert.deepStrictEqual(w.L.rect("arsenal", 1), x.with(() => x.L.rect("arsenal", 1)), "a place no board shows is answered as it was"); });
  n.with(() => assert.notStrictEqual(n.L.rect("grave", 0).x, 214));
});

test("a hand centred in a wide window tells the plates over it how far it moved; a hand at the gutter says nothing", () => {
  const at = left => { const t = table(null, {".handrow > .cd": [0, 0, 80, 112, left], ".tray": [0, 600, 800, 150]}, {"--gut": "10px"}); return t.with(() => t.L.rowAt()); };
  assert.strictEqual(at(10), 0); assert.strictEqual(at(260), 250);
});

test("a length the sheet writes as a sum is measured, and the ruler is taken away again", () => {
  const t = table(null, {}, {"--cw-glimpse": "calc(clamp(340px, 378px, 560px)*.716)", "--cw-glimpse-pitch": "104px"});
  t.with(() => assert.strictEqual(t.L.rect("glimpse").w, 275)); assert.strictEqual(t.stage.kids, 0);
  const p = table(null, {}, {"--cw-glimpse": "262px"}); p.with(() => assert.strictEqual(p.L.rect("glimpse").w, 262));
});

/* ---- a mouse over a card on a board ---- */
test("a mouse reads a card where it lies; a finger, a card already large and a card with no face get no copy, and the press still opens it", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "ui", "card.js"), "utf8"), a = src.indexOf("function hovered("), body = src.slice(a, src.indexOf("\n}\n", a) + 2);
  const run = fine => { const log = []; const h = new Function("fineMouse", "zoomOn", "zoomOff", body + "; return hovered;")(() => fine, (c, cell) => log.push(["on", c.id, !!cell]), () => log.push(["off"])); return {log, h: h({onPointerDown: () => log.push(["press"])})}; };
  const cell = (w, img) => { const cd = {id: "cd", classList: {contains: () => true}, querySelector: () => img ? {} : null}; return {classList: {contains: () => false}, offsetWidth: w, querySelector: () => cd}; };
  const m = run(true); m.h.onPointerEnter({pointerType: "mouse", currentTarget: cell(100, true)}); assert.deepStrictEqual(m.log, [["on", "cd", true]]);
  m.h.onPointerDown({}); assert.deepStrictEqual(m.log.slice(1), [["off"], ["press"]]);
  for(const [t, w, i] of [["touch", 100, true], ["mouse", 220, true], ["mouse", 100, false]]){ const r = run(true); r.h.onPointerEnter({pointerType: t, currentTarget: cell(w, i)}); assert.deepStrictEqual(r.log, [], t + " " + w + " " + i); }
  assert.strictEqual(run(false).h.onPointerEnter, undefined, "a phone's cell is the one it was");
});
