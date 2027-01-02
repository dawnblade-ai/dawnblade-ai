/* THE PAGER (ui/table.js PAGES / makePager, ui/tablescreen.js holdHistory, ui/layout.js offscreen, ui/director.js makeResolver, ui/session.js heroCard):
   the pure and fakeable halves of docs/crescendo/MAT.md "The system", no browser (tools/ui-drive.js --only mat is the page). Every rule
   here was sabotaged once when written (the number changed, the drill turned red). */
const test = require("node:test");
const assert = require("node:assert");
const T = require("../ui/table.js");
const App = require("../ui/app.js"), TS = require("../ui/tablescreen.js"), Full = require("../ui/fullscreen.js");
const Layout = require("../ui/layout.js"), fs = require("fs"), path = require("path");
const Dir = require("../ui/director.js");

const W = 393;

test("PAGES: your board | the table | their board, ONE constant; the table is home and rests at 0", () => {
  assert.deepStrictEqual(T.PAGES, ["you", "table", "opp"]);
  assert.strictEqual(T.HOME, "table");
  assert.strictEqual(T.restX(1, W), 0);
  assert.strictEqual(T.restX(0, W), W, "your board is the LEFT page: the track sits a page to the right to show it");
  assert.strictEqual(T.restX(2, W), -W);
});

test("a board lies on the side its life bar stands on: where they went first, theirs is the left page, and home stays home", () => {
  const P = require("../ui/pager.js"); assert.deepStrictEqual(P.order(false), ["you", "table", "opp"]); assert.deepStrictEqual(P.order(true), ["opp", "table", "you"]); assert.deepStrictEqual(P.PAGES, ["you", "table", "opp"], "and the list itself is as it was"); assert.strictEqual(P.order(true).indexOf(P.HOME), P.HOME_I);
});

test("the axis is picked in the first 10 px: |dx| > 1.2 |dy| is a page pan", () => {
  assert.strictEqual(T.pagerAxis(9, 0), null);
  assert.strictEqual(T.pagerAxis(0, 9.9), null);
  assert.strictEqual(T.pagerAxis(10, 0), "x");
  assert.strictEqual(T.pagerAxis(12, 9), "x");    /* 12 > 1.2 * 9 = 10.8 */
  assert.strictEqual(T.pagerAxis(10, 9), "y");    /* 10 < 10.8: not ours */
  assert.strictEqual(T.pagerAxis(-14, 3), "x");
  assert.strictEqual(T.pagerAxis(3, 14), "y");
});

test("the track follows the finger 1:1 and rubber-bands (x0.35) past either end", () => {
  assert.strictEqual(T.pagerX(1, 100, W), 100);
  assert.strictEqual(T.pagerX(1, -100, W), -100);
  assert.strictEqual(T.pagerX(0, 50, W), W + 50 * 0.35, "past your board: banded");
  assert.strictEqual(T.pagerX(0, -50, W), W - 50, "back toward the table is 1:1");
  assert.strictEqual(T.pagerX(2, -50, W), -W - 50 * 0.35, "past their board: banded");
  assert.strictEqual(T.pagerX(2, 50, W), -W + 50);
  assert.ok(Math.abs(T.pagerX(1, 3 * W, W) - (W + 2 * W * 0.35)) < 1e-9, "a drag longer than a page still bands from the end, never beyond it");
});

test("release commits past 30 % of the width, or past 0.4 px/ms; else it snaps back; one page at most; the ends hold", () => {
  assert.strictEqual(T.pagerLand(1, 0.29 * W, 0, W), 1);
  assert.strictEqual(T.pagerLand(1, 0.31 * W, 0, W), 0, "right = your board (the left page)");
  assert.strictEqual(T.pagerLand(1, -0.31 * W, 0, W), 2, "left = their board");
  assert.strictEqual(T.pagerLand(1, 0.05 * W, 0.41, W), 0, "a flick");
  assert.strictEqual(T.pagerLand(1, -0.05 * W, -0.41, W), 2);
  assert.strictEqual(T.pagerLand(1, 0.05 * W, 0.39, W), 1, "slower than a flick");
  assert.strictEqual(T.pagerLand(1, 3 * W, 5, W), 0, "never two pages");
  assert.strictEqual(T.pagerLand(0, 0.9 * W, 2, W), 0, "your board is the first page");
  assert.strictEqual(T.pagerLand(2, -0.9 * W, -2, W), 2, "their board is the last");
  assert.strictEqual(T.pagerLand(0, -0.4 * W, 0, W), 1, "back toward home commits too");
  assert.strictEqual(T.pagerLand(2, 0.4 * W, 0, W), 1);
});

/* ---- the pager's runtime on a fake DOM ---- */
function rig(opts){
  const L = {}, tr = {style: {transform: "", willChange: "", setProperty(k, v){ this[k] = v; }}, mid: null, anims: []}, pages = [], clock = {t: 1000};
  tr.children = ["you", "table", "opp"].map(id => { const a = {}; return {id, a, hasAttribute: k => k in a, setAttribute: (k, v) => { a[k] = v; }, removeAttribute: k => { delete a[k]; }}; });
  if(opts && opts.animate) tr.animate = () => { const a = {cancelled: false, cancel(){ a.cancelled = true; }}; tr.anims.push(a); return a; };
  const el = {clientWidth: W, firstElementChild: tr, addEventListener: (n, f) => { L[n] = f; }, removeEventListener: n => { delete L[n]; }, setPointerCapture(){}, releasePointerCapture(){}};
  const R = {document: {documentElement: {}}, getComputedStyle: () => ({getPropertyValue: () => "220ms", transform: tr.mid != null ? "matrix(1,0,0,1," + tr.mid + ",0)" : tr.style.transform ? "matrix(1,0,0,1," + /\(([-\d.]+)px/.exec(tr.style.transform)[1] + ",0)" : "none"}),
    DOMMatrix: class { constructor(t){ this.m41 = +/matrix\(1,0,0,1,([-\d.]+),0\)/.exec(t)[1]; } },
    addEventListener(n, f){ L["win:" + n] = f; if(/^pointer(move|up|cancel)$/.test(n)) L[n] = f; }, removeEventListener(n){ delete L["win:" + n]; if(/^pointer(move|up|cancel)$/.test(n)) delete L[n]; }, matchMedia: () => ({matches: false}), performance: {now: () => clock.t},
    setTimeout, clearTimeout};
  const o = {off: false}, pg = T.makePager({root: R, onPage: (id, how) => pages.push([id, how]), off: () => o.off});
  pg.ref(el);
  const ev = (type, x, y, extra) => ({type, pointerId: 1, pointerType: "mouse", button: 0, clientX: x, clientY: y, timeStamp: clock.t, target: {closest: () => null}, preventDefault(){}, stopPropagation(){}, ...extra});
  const swipe = (x0, y0, dx, dy, n, dt, target) => {
    L.pointerdown(ev("pointerdown", x0, y0, target ? {target} : {}));
    for(let k = 1; k <= n; k++){ clock.t += dt; L.pointermove(ev("pointermove", x0 + dx * k / n, y0 + dy * k / n)); }
    L.pointerup(ev("pointerup", x0 + dx, y0 + dy));
  };
  return {pg, L, tr, pages, o, swipe, ev, clock, key: k => L["win:keydown"]({key: k, target: {tagName: "DIV"}})};
}
const px = r => parseFloat(/translate3d\(([-\d.]+)px/.exec(r.tr.style.transform)[1]);

test("makePager: a slow 40 % drag right lands on your board; the track rests where the page is", () => {
  const r = rig();
  r.swipe(200, 300, 0.4 * W, 3, 10, 30);
  assert.strictEqual(r.pg.g.page, "you");
  assert.deepStrictEqual(r.pages.map(p => p[0]), ["you"]);
  assert.strictEqual(r.tr.style.transform, "translate3d(" + W + "px,0,0)");
  r.swipe(200, 300, -0.4 * W, 3, 10, 30);
  assert.strictEqual(r.pg.g.page, "table");
  assert.strictEqual(r.tr.style.transform, "", "at rest on the table the track carries no transform: every box is today's");
});

test("makePager: a drag under 30 % and slow snaps back; a vertical drag is not a pan; the hand row owns its own swipes", () => {
  const r = rig();
  r.swipe(200, 300, 0.2 * W, 2, 10, 40);
  assert.strictEqual(r.pg.g.page, "table"); assert.deepStrictEqual(r.pages, []);
  r.swipe(200, 300, 20, 200, 10, 30);
  assert.strictEqual(r.pg.g.page, "table"); assert.strictEqual(r.tr.style.transform, "", "a vertical drag never moved the track");
  /* the hand row, and a replay's life line (ui/replay.js), are slid along themselves */
  [".handrow", ".rp-line"].forEach(own => { r.swipe(200, 600, 0.8 * W, 0, 10, 30, {closest: s => s.split(",").includes(own) ? {} : null});
    assert.strictEqual(r.pg.g.page, "table", "a swipe that starts on " + own + " never turns the page"); });
});

test("makePager: a flick commits, mid-drag the track is 1:1, the end rubber-bands", () => {
  const r = rig();
  r.L.pointerdown(r.ev("pointerdown", 200, 300));
  r.clock.t += 10; r.L.pointermove(r.ev("pointermove", 240, 301));
  assert.strictEqual(r.tr.style.transform, "translate3d(40px,0,0)", "1:1 from the first frame after the lock");
  r.L.pointerup(r.ev("pointerup", 240, 301));
  assert.strictEqual(r.pg.g.page, "you", "40 px in 10 ms is 4 px/ms: a flick");
  r.L.pointerdown(r.ev("pointerdown", 200, 300)); r.clock.t += 400; r.L.pointermove(r.ev("pointermove", 320, 300));
  assert.ok(Math.abs(px(r) - (W + 120 * 0.35)) < 1e-9, "past your board it bands: " + r.tr.style.transform);
  r.clock.t += 300; r.L.pointerup(r.ev("pointerup", 320, 300));
  assert.strictEqual(r.pg.g.page, "you"); assert.strictEqual(r.tr.style.transform, "translate3d(" + W + "px,0,0)");
});

test("makePager: a finger that stopped before it lifted has no velocity (a 22 % drag, then a rest, snaps back)", () => {
  const r = rig();
  r.L.pointerdown(r.ev("pointerdown", 200, 300));
  for(let k = 1; k <= 8; k++){ r.clock.t += 16; r.L.pointermove(r.ev("pointermove", 200 + 0.22 * W * k / 8, 300)); }
  r.clock.t += 150; r.L.pointerup(r.ev("pointerup", 200 + 0.22 * W, 300));
  assert.strictEqual(r.pg.g.page, "table");
  r.L.pointerdown(r.ev("pointerdown", 200, 300));
  for(let k = 1; k <= 8; k++){ r.clock.t += 16; r.L.pointermove(r.ev("pointermove", 200 + 0.22 * W * k / 8, 300)); }
  r.clock.t += 5; r.L.pointerup(r.ev("pointerup", 200 + 0.22 * W, 300));
  assert.strictEqual(r.pg.g.page, "you", "the same drag released at speed (0.6 px/ms) is a flick");
});

/* a SPARSE stream (a busy frame, a slow phone, WebKit's headless moves at the tall band): the moves arrive ~45 ms apart, so the 100 ms window
   before the lift holds one move; the sample just before the window anchors the velocity. v7.25's first gate: a 14 % flick read as no velocity. */
test("makePager: a flick whose moves arrive far apart still commits; the same sparse drag that stops before the lift does not", () => {
  const r = rig();
  r.L.pointerdown(r.ev("pointerdown", 200, 300));
  for(let k = 1; k <= 3; k++){ r.clock.t += 45; r.L.pointermove(r.ev("pointermove", 200 + 0.14 * W * k / 3, 300)); }
  r.clock.t += 2; r.L.pointerup(r.ev("pointerup", 200 + 0.14 * W, 300));
  assert.strictEqual(r.pg.g.page, "you", "55 px over 92 ms (0.6 px/ms) is a flick, however few moves carried it");
  r.pg.go("table", "dot");
  r.L.pointerdown(r.ev("pointerdown", 200, 300));
  for(let k = 1; k <= 3; k++){ r.clock.t += 45; r.L.pointermove(r.ev("pointermove", 200 + 0.14 * W * k / 3, 300)); }
  r.clock.t += 140; r.L.pointerup(r.ev("pointerup", 200 + 0.14 * W, 300));
  assert.strictEqual(r.pg.g.page, "table", "a finger that rested 140 ms before it lifted has no velocity");
});

test("makePager: a finger that lands on a settling track freezes it where it is, and a plain lift finishes the settle", () => {
  const r = rig({animate: true});
  r.key("ArrowLeft");                                   /* the slide to your board starts: the end pose is the style, an animation carries it */
  assert.strictEqual(r.tr.style.transform, "translate3d(" + W + "px,0,0)"); assert.strictEqual(r.tr.anims.length, 1);
  r.tr.mid = 150;                                       /* the track is 150 px into its slide */
  r.L.pointerdown(r.ev("pointerdown", 200, 300));
  assert.ok(r.tr.anims[0].cancelled, "the slide stopped under the finger"); assert.strictEqual(r.tr.style.transform, "translate3d(150px,0,0)");
  r.tr.mid = null; r.L.pointerup(r.ev("pointerup", 200, 300));
  assert.strictEqual(r.pg.g.page, "you"); assert.strictEqual(r.tr.style.transform, "translate3d(" + W + "px,0,0)", "a tap on a settling track does not strand it");
  assert.strictEqual(r.tr.anims.length, 2);
});

/* V7: `inert` restyles everything inside the page it lands on, so the page left behind is sealed when the track RESTS. The page that arrives is open
   from the first frame: the table comes home by itself when a decision opens, and a press on the hand mid-slide must find the hand (tools/ui-chaos.js, v9.10) */
test("makePager: the page that arrives is live at once, the page left behind is sealed after the slide, not during it", () => {
  const r = rig({animate: true}), kids = r.tr.children, live = () => kids.filter(e => !e.hasAttribute("inert")).map(e => e.id).join(), read = () => kids.filter(e => e.a["aria-hidden"] !== "true").map(e => e.id).join();
  assert.strictEqual(live(), "table"); assert.strictEqual(read(), "table");
  r.key("ArrowLeft"); assert.strictEqual(live(), "you,table", "the table is not sealed while the track moves; your board is open already");
  assert.strictEqual(kids.filter(e => e.hasAttribute("data-on")).map(e => e.id).join(), "you", "one page is the chosen one, from the start");
  r.tr.anims[0].onfinish(); assert.strictEqual(live(), "you"); assert.strictEqual(read(), "you");
  r.key("ArrowRight"); r.key("ArrowRight"); r.tr.anims[r.tr.anims.length - 1].onfinish(); assert.strictEqual(live(), "opp");
});
test("makePager: a finger that stops a slide on its last pixel still settles it, so no page stays sealed", () => {
  const r = rig({animate: true}), kids = r.tr.children, live = () => kids.filter(e => !e.hasAttribute("inert")).map(e => e.id).join();
  r.key("ArrowLeft"); r.tr.anims[0].onfinish(); assert.strictEqual(live(), "you");
  r.key("ArrowRight"); r.tr.mid = 0;                    /* home is reached, the browser has not said so yet */
  r.L.pointerdown(r.ev("pointerdown", 200, 300)); r.tr.mid = null; r.L.pointerup(r.ev("pointerup", 200, 300));
  assert.strictEqual(live(), "table"); assert.strictEqual(r.pg.g.moving, false); assert.strictEqual(r.pg.g.anim, null);
});
/* V7: a grid measures its items at one size and lays them out at another; a mat page is a size container, so as grid items both hidden
   boards were laid out from nothing on every layout of the page */
test("the track is a flex row, never a grid", () => {
  const css = require("fs").readFileSync(require("path").join(__dirname, "../ui/table.css"), "utf8"), rule = css.match(/^\.track\{[^}]*\}/m)[0];
  assert.match(rule, /display:flex/); assert.ok(!/grid/.test(rule));
  assert.match(css, /^\.pg\{flex:1 1 0;/m);
  assert.ok(!/^\.stage[^{]*\{--an-bot:0/m.test(css), "a variable on the stage restyles every element under it at each page turn");
});

test("makePager: a pan hears its end on the window (a lift over a sheet that opened), and a mouse that moves with no button down ends it", () => {
  const r = rig();
  r.L.pointerdown(r.ev("pointerdown", 200, 300)); r.clock.t += 20; r.L.pointermove(r.ev("pointermove", 230, 300));
  assert.ok(r.pg.g.ptr && r.pg.g.ptr.axis === "x");
  r.clock.t += 400; r.L.pointermove(r.ev("pointermove", 260, 300, {buttons: 0}));
  assert.strictEqual(r.pg.g.ptr, null, "a hovering mouse does not drag the track");
  assert.strictEqual(r.pg.g.page, "table", "a short, slow, abandoned pan snaps back");
  assert.strictEqual(r.tr.style.transform, "");
  assert.ok(r.L["win:pointerup"] && r.L["win:pointermove"] && r.L["win:pointercancel"], "the end is heard on the window");
});

test("makePager: keys step one page and clamp at the ends; a sheet (off) owns the touch and the keys; a form field keeps its arrows", () => {
  const r = rig();
  r.key("ArrowRight"); assert.strictEqual(r.pg.g.page, "opp");
  r.key("ArrowRight"); assert.strictEqual(r.pg.g.page, "opp");
  r.key("ArrowLeft"); r.key("ArrowLeft"); assert.strictEqual(r.pg.g.page, "you");
  r.key("ArrowLeft"); assert.strictEqual(r.pg.g.page, "you");
  r.o.off = true;
  r.key("ArrowRight"); assert.strictEqual(r.pg.g.page, "you", "an open sheet owns the keys");
  r.swipe(200, 300, -0.9 * W, 0, 10, 30); assert.strictEqual(r.pg.g.page, "you", "and the touch");
  r.o.off = false;
  r.L["win:keydown"]({key: "ArrowRight", target: {tagName: "INPUT"}}); assert.strictEqual(r.pg.g.page, "you");
  const n = r.pages.length;
  r.pg.go("opp", "dot"); assert.strictEqual(r.pg.g.page, "opp"); assert.deepStrictEqual(r.pages[r.pages.length - 1], ["opp", "dot"]);
  r.pg.go("opp", "dot"); assert.strictEqual(r.pages.length, n + 1, "going where you already are is no event");
});

test("makePager: abort (the table coming back by itself) drops the finger's pan; the next release is not a tap", () => {
  const r = rig();
  r.L.pointerdown(r.ev("pointerdown", 200, 300)); r.clock.t += 30; r.L.pointermove(r.ev("pointermove", 260, 300));
  r.pg.abort(); r.pg.go("table", "ask");
  r.clock.t += 30; r.L.pointermove(r.ev("pointermove", 330, 300)); r.L.pointerup(r.ev("pointerup", 330, 300));
  assert.strictEqual(r.pg.g.page, "table"); assert.strictEqual(r.tr.style.transform, "");
});

/* ---- history: back never drops a live game ---- */
function fakeRoot(late){
  const stack = [{dawn: "arrival"}], at = {i: 0}, L = {};
  const H = {pushState: s => { stack.length = at.i + 1; stack.push(s); at.i++; }, get state(){ return stack[at.i]; }, back(){ H.go(-1); },
    go(n){ if(late) return void setTimeout(() => H.land(n), late); H.land(n); }, land(n){ const to = at.i + n; if(to < 0 || to >= stack.length) return; at.i = to; setTimeout(() => (L.popstate || []).slice().forEach(f => f()), 0); }};
  /* listeners as a browser keeps them: several per event (the table's and the flow's both hear a popstate) */
  return {stack, at, H, root: {history: H, addEventListener: (n, f) => { (L[n] = L[n] || []).push(f); }, removeEventListener: (n, f) => { L[n] = (L[n] || []).filter(g => g !== f); }}};
}
const tick = () => new Promise(r => setTimeout(r, 5));

test("history: a mat page pushes an entry, popstate returns home, the sentinel keeps a back gesture from leaving the game", async () => {
  const f = fakeRoot(), h = {sentinel: false, mat: false, skip: 0, over: false}, went = [], pager = {go: (id, how) => { went.push([id, how]); }};
  const off = TS.holdHistory(f.root, h, pager);
  assert.strictEqual(f.H.state.dawn, "table", "the sentinel is armed");
  TS.pageHistory(f.root, h, "you", "swipe");
  assert.strictEqual(f.H.state.dawn, "mat"); assert.strictEqual(h.mat, true);
  TS.pageHistory(f.root, h, "opp", "portrait");
  assert.strictEqual(f.stack.length, 3, "mat to mat adds no second entry");
  f.H.go(-1); await tick();                               /* a back gesture on a mat page */
  assert.deepStrictEqual(went, [["table", "pop"]]); assert.strictEqual(f.H.state.dawn, "table");
  f.H.go(-1); await tick();                               /* a back gesture on the table: onto the arrival entry, then the sentinel is put back */
  assert.strictEqual(f.H.state.dawn, "table", "the game stays on the page: the sentinel is re-armed");
  TS.pageHistory(f.root, h, "you", "swipe"); TS.pageHistory(f.root, h, "table", "swipe");   /* home by the UI: its own back() is not a user's */
  await tick();
  assert.strictEqual(f.H.state.dawn, "table"); assert.strictEqual(h.mat, false);
  assert.strictEqual(went.length, 1, "the UI's own back() did not call the pager again");
  h.over = true; f.H.go(-1); await tick();
  assert.strictEqual(f.H.state.dawn, "arrival", "once the game is over the sentinel is not re-armed: a back may leave");
  off();
});

test("history: leaving the table unwinds what it pushed; with no history API nothing happens", async () => {
  const f = fakeRoot(), h = {sentinel: false, mat: false, skip: 0, over: false};
  const off = TS.holdHistory(f.root, h, {go(){}});
  TS.pageHistory(f.root, h, "opp", "swipe");
  off(); await tick();
  assert.strictEqual(f.H.state.dawn, "arrival", "sentinel and mat entry both popped");
  assert.doesNotThrow(() => TS.holdHistory({}, {sentinel: false, mat: false, skip: 0}, {go(){}})());
  TS.pageHistory({}, {sentinel: false}, "you", "swipe");
});

/* v9.90: on a slow phone the table's own step back lands after the next screen stands. It was taken for the player's Back: a replay opened from the result shut by itself */
async function slow(FL, TSC){
  const f = fakeRoot(60), pressed = [], F = {held: false, skip: 0, screen: () => scr}; let scr = "f1"; Object.assign(f.root, {setTimeout: (g, ms) => setTimeout(g, ms), document: {querySelector: q => q === Full.BACK ? {click(){ pressed.push(scr); scr = "f1"; }} : null}});
  const h = FL.holdFlow(f.root, F), wait = ms => new Promise(r => setTimeout(r, ms)); h.sync(); scr = "table"; const off = TSC.holdHistory(f.root, {sentinel: false, mat: false, skip: 0, over: true}, {go(){}}); h.sync();
  scr = "replay"; off(); h.sync(); await wait(200); const alone = pressed.join(), held = F.held, n = f.stack.length; f.H.go(-1); await wait(120); h.off(); return {alone, held, n, pressed: pressed.join(), state: f.H.state.dawn};
}
test("history: the table's own step back that lands late is no Back of the player's, and the next one is", async () => {
  assert.deepStrictEqual(await slow(Full, TS), {alone: "", held: true, n: 2, pressed: "replay", state: "arrival"});
});
test("SABOTAGE: a screen that holds its entry before the table's step has landed is shut by it", async () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "ui", "fullscreen.js"), "utf8"), m = {exports: {}}; assert.ok(src.includes("if(going()){ r.dawnGoing = 0; return; }")); new Function("module", "exports", "require", src.replace("const going = () => r.dawnGoing && Date.now() - r.dawnGoing < 2000;", "const going = () => false;"))(m, m.exports, x => require(path.join(__dirname, "..", "ui", x)));
  assert.strictEqual((await slow(m.exports, TS)).alone, "replay");
});

test("history: on a flow screen a back gesture presses the screen's Back button; the title lets go; a table on top unwinds past it (P16a)", async () => {
  const f = fakeRoot(), F = {held: false, skip: 0, screen: () => scr}, pressed = [];
  let scr = "f1", back = {disabled: false, click(){ pressed.push(scr); scr = scr === "f3" ? "f2" : "f1"; }};
  Object.assign(f.root, {setTimeout: (g, ms) => setTimeout(g, ms), document: {querySelector: q => q === Full.BACK ? back : null}});
  const h = Full.holdFlow(f.root, F);
  h.sync(); assert.strictEqual(f.stack.length, 1, "the title holds nothing");
  scr = "f2"; h.sync(); scr = "f3"; h.sync();
  assert.strictEqual(f.stack.length, 2, "one entry for the whole flow, not one per screen");
  f.H.go(-1); await tick(); await tick();               /* a back gesture on F3 */
  assert.deepStrictEqual(pressed, ["f3"], "F3's Back was pressed"); assert.strictEqual(scr, "f2");
  assert.strictEqual(f.H.state.dawn, "flow", "still on a flow screen: the entry is held again");
  f.H.go(-1); await tick(); await tick();               /* a back gesture on F2: its Back goes to the title */
  assert.deepStrictEqual(pressed, ["f3", "f2"]); assert.strictEqual(scr, "f1");
  assert.strictEqual(f.H.state.dawn, "arrival", "on the title nothing is held: the next back leaves the page");
  scr = "f4"; h.sync(); scr = "table";                  /* a game sits: the table pushes its own entries on top of ours */
  const t = {sentinel: false, mat: false, skip: 0, over: false}, off = TS.holdHistory(f.root, t, {go(){}});
  scr = "f3"; off(); await tick(); await tick();       /* the table leaves onto F3 ("New table"): it unwinds onto our entry */
  assert.deepStrictEqual(pressed, ["f3", "f2"], "a table unwinding is no back gesture");
  assert.strictEqual(scr, "f3"); assert.strictEqual(f.H.state.dawn, "flow");
  scr = "f1"; h.sync(); await tick();
  assert.strictEqual(f.H.state.dawn, "arrival", "back on the title, the held entry is let go");
  assert.doesNotThrow(() => Full.holdFlow({}, F).sync());
  h.off();
});

/* ---- flights resolve only inside the table page ---- */
test("layout: while a mat page shows, a table box answers off the layer (no flight lands on it); the bout is real at every page", () => {
  const stage = {getBoundingClientRect: () => ({left: 0, top: 0, width: W, height: 660}), clientWidth: W, querySelector: () => null};
  const L = Layout.create(() => stage, 0, new Map());
  const grave = L.rect("grave", 1);
  assert.ok(L.rect("chain").x > -100, "on the table page the (unmeasured) fallback is used");
  L.offscreen = () => true;
  ["chain", "grave", "deck", "arsenal", "wall", "pile", "oppHand", "hand"].forEach(pl => assert.ok(L.rect(pl, 0).x < -1000, pl + " is offscreen on a mat page"));
  assert.ok(L.rect("bout", 0).x > -100, "the bout is not on a page");
  assert.ok(L.rect("loser", 1).x > -100);
  L.offscreen = () => false;
  assert.deepStrictEqual(L.rect("grave", 1), grave);
});

/* J256: at the right of the centre stand the plate that says whose move it is and "Hit for". Measured on the page: the plate begins 101 px from the
   edge on the smallest phone, 126 at 390 and 393, 128 at 430 (tokens.css: the card's width there) */
test("layout: the big card of a play leaves the words at the right of the centre free on a phone, and stands in the middle where there is room", () => {
  const file = require.resolve("../ui/layout.js"), kept = require.cache[file], selfWas = globalThis.self; delete require.cache[file]; globalThis.self = globalThis; const Fresh = require(file);   /* its `root` is this global */
  require.cache[file] = kept; if(selfWas === undefined) delete globalThis.self; else globalThis.self = selfWas;
  const had = globalThis.getComputedStyle, at = (w, card) => { const stage = {getBoundingClientRect: () => ({left: 0, top: 0, width: w, height: 800}), clientWidth: w, querySelector: () => null};
    globalThis.getComputedStyle = () => ({getPropertyValue: n => n === "--cw-glimpse" ? card[0] + "px" : n === "--cw-glimpse-pitch" ? card[1] + "px" : ""}); return Fresh.create(() => stage, 0, new Map()); };
  try {
    for(const [w, card, plate] of [[375, [190, 80], 101], [390, [232, 92], 126], [393, [232, 92], 126], [430, [262, 104], 128]]){
      const L = at(w, card), g = L.rect("glimpse"); assert.ok(g.x >= 8 && g.x + g.w <= w - plate, w + ": " + (g.x + g.w));
      L.extras = 1; assert.equal(L.rect("glimpse").x, g.x, w + ": a pitched card moves it"); L.extras = 0;
      L.under = {k: .8, y: 90}; const u = L.rect("glimpse"); assert.ok(u.x + u.w <= w - plate, w + ": under the notices"); L.under = null;
      const m = L.rect("glimpse", "mid"); assert.equal(m.x, (w - m.w) / 2, "a change of form has the whole table");
    }
    const d = at(1280, [262, 104]).rect("glimpse"); assert.equal(d.x, (1280 - 262) / 2);
  } finally { globalThis.getComputedStyle = had; }
});

test("layout: the shake moves the page that shows (the mat over the table), the world otherwise", () => {
  const marks = {world: {n: "world"}, mat: {n: "mat"}};
  const stage = {getBoundingClientRect: () => ({left: 0, top: 0, width: W, height: 660}), clientWidth: W,
    querySelector: sel => sel === ".world" ? marks.world : sel === ".pg[data-on] > .mat-page" ? marks.mat : null};
  const L = Layout.create(() => stage, 0, new Map());
  assert.strictEqual(L.el("world"), marks.world);
  L.offscreen = () => true;
  assert.strictEqual(L.el("world"), marks.mat);
});

test("director: a flight never resolves to a card inside a side page", () => {
  const inMat = {id: "mat", closest: s => /page-you/.test(s) ? {} : null}, onTable = {id: "table", closest: () => null};
  const res = Dir.makeResolver({querySelector: () => inMat, querySelectorAll: () => [inMat, onTable]});
  assert.strictEqual(res("uid:7", {}), onTable);
  assert.strictEqual(Dir.makeResolver({querySelector: () => onTable, querySelectorAll: () => [onTable]})("uid:7", {}), onTable);
  assert.strictEqual(Dir.makeResolver({querySelector: () => inMat, querySelectorAll: () => [inMat]})("uid:7", {}), null, "only a mat copy: no target, the beat applies its end pose");
});

/* ---- the hero card for the mat's hero cell ---- */
test("session: the dealt table carries each hero's resolved card (a mirror: both seats, T1)", () => {
  const W0 = require("./helpers/extract").loadData(), env = {...W0, DAWN_POOL: require("../data/pool.js")};
  Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnLocal: "local", DawnView: "view"})
    .forEach(([k, f]) => { env[k] = require("../engine/" + f + ".js"); });
  const S = require("../ui/session.js");
  const d = S.deal({hero: "iyslander", foe: "viserai", seed: "2", first: 0}, env);
  assert.strictEqual(d.card.length, 2);
  d.card.forEach((c, i) => { assert.ok(c && c.name && Array.isArray(c.ty), "seat " + i + " has a card"); assert.strictEqual(d.art[i], c.img || null, "the art is the card's own image"); });
  assert.match(d.card[0].name, /Iyslander/i); assert.match(d.card[1].name, /Viserai/i);
  const x = S.deal({hero: "iyslander", foe: "iyslander", seed: "2", first: 0}, env);
  assert.strictEqual(S.DUMMY, undefined, "the session has no Dummy seat any more");
  assert.strictEqual(x.card[1].name, x.card[0].name); assert.strictEqual(x.art[1], x.art[0]);
});

test("makePager: a drag that starts on the announcer's scrim turns the page; the same drag from any other window element does not (REVIEW-3 #3)", () => {
  const r = rig(), scrim = {classList: {contains: c => c === "an-scrim"}, closest: () => null}, other = {classList: {contains: () => false}, closest: () => null};
  const swipeFrom = (target, dx) => {
    r.L["win:pointerdown"](r.ev("pointerdown", 200, 300, {target}));
    for(let k = 1; k <= 10; k++){ r.clock.t += 30; r.L.pointermove(r.ev("pointermove", 200 + dx * k / 10, 302)); }
    r.L.pointerup(r.ev("pointerup", 200 + dx, 302));
  };
  swipeFrom(other, 0.5 * W);
  assert.strictEqual(r.pg.g.page, "table", "a press on any other window element is not the pager's");
  swipeFrom(scrim, 0.5 * W);
  assert.strictEqual(r.pg.g.page, "you", "a drag on the scrim is a page turn");
  r.pg.go("table");
  r.L["win:pointerdown"](r.ev("pointerdown", 200, 300, {target: scrim})); r.L.pointerup(r.ev("pointerup", 200, 300));
  assert.strictEqual(r.pg.g.page, "table", "a press that does not move is no pan (the scrim's own handler skips)");
});
