/* ============================================================
   ui-tune.test.js — THE FINE-TUNE PAGE (ui/tune.js, v8.99) and THE OVER-PITCH as the table shows it (ui/model.js `excessNow`)

   User, 2026-12-22: "Add in any settings that the player can use to fine tune their experience such as hold time and notification time ...
   the auto pitch that could help pros play faster" and "be sure the over pitch mechanism is correct ... you can only over pitch if you can
   under pitch first." Properties: a setting nobody made changes nothing; a stored one is read back, a spoiled one is not; auto pitch
   pays what the judge will take and presses nothing; auto pass passes only a bare pass, alone, never the end of a turn; and a card the
   cost does not need is never offered.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const W = require("./helpers/extract").loadData(), ROOT = path.join(__dirname, "..");
const env = {...W, DAWN_POOL: require("../data/pool.js")};
Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnView: "view", DawnPriority: "priority", DawnEffects: "effects", DawnParser: "parser"})
  .forEach(([k, f]) => { env[k] = require(path.join(ROOT, "engine", f + ".js")); });
const S = require("../ui/session.js"), T = require("../ui/table.js"), M = require("../ui/model.js"), J = env.DawnJudge;

/* the page's globals: a storage, the AI's module, the document's root element */
const box = new Map(), css = {};
Object.assign(globalThis, {self: globalThis, DawnSparring: env.DawnSparring, document: {documentElement: {style: {setProperty: (k, v) => { css[k] = v; }}}}});
Object.defineProperty(globalThis, "localStorage", {configurable: true, value: {getItem: k => box.has(k) ? box.get(k) : null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k)}});
const U = require("../ui/tune.js");
delete globalThis.self;

const deal = (hero, foe, seed) => S.deal({hero, foe, seed, first: 0}, env).state;
const modelOf = st => T.model(env.DawnView.view(st, 0), {seat: 0, holder: J.waitingOn(st), legal: a => J.legal(st, a, 0), ui: {}, excess: uid => M.excessNow(st, 0, uid),
  defending: env.DawnPriority.canDeclareDefenders(st, 0), game: {slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef}, paySum: J.paySum, art: [null, null], name: i => i ? "Foe" : "You", hitOf: () => null, wallOf: () => 0});
const step = (st, a) => { const o = J.reduce(st, a, 0); assert.equal(o.error, null, JSON.stringify(a) + ": " + o.error); return o.state; };

test("untouched, every setting is the game as it was: 1 s holds, the helpers off, the notice time from Speed", () => {
  box.clear();
  for(const t of [undefined, "", "go", "careful"]) assert.equal(U.actMs(1000, t), 1000); assert.equal(U.actMs(500), 500); assert.equal(U.actMs(0), 0, "a tap stays a tap");
  assert.equal(U.get("read"), 1000); assert.equal(U.get("autoPitch"), false); assert.equal(U.get("autoPass"), false); assert.equal(U.get("allArt"), false); assert.equal(U.get("big"), null);
  assert.equal(U.get("notice"), 4000); box.set("dawnui.speed", "quick"); assert.equal(U.get("notice"), 3000); box.set("dawnui.speed", "instant"); assert.equal(U.get("notice"), 2000);
  box.clear();
});

test("a choice is kept and read back; a spoiled one counts as none; reset forgets them all and nothing else", () => {
  box.clear(); box.set("dawnui.speed", "quick");
  for(const n of Object.keys(U.DEFS)){ const o = U.DEFS[n].opts, r = U.DEFS[n].range, vals = o || r || [true, false]; for(const v of vals){ U.set(n, v); assert.equal(U.get(n), v, n + " " + v); assert.equal(U.chosen(n), v); } }
  /* J500: each color has its own hold, and the one hold of before v9.73 speaks for a color not set yet */
  U.reset(); box.set("dawnui.holdact", "300"); const all = () => ["go", "careful", ""].map(t => U.actMs(1000, t));
  assert.deepEqual(all(), [300, 300, 300]); U.set("holdPlay", 0); assert.deepEqual(all(), [300, 300, 0], "a tap; the others stay");
  U.set("holdGo", 200); U.set("holdCareful", 2000); assert.deepEqual(all(), [200, 2000, 0]); assert.equal(U.actMs(700, "careful"), 1400);
  for(const v of ["77777", "-100", "250", "abc"]){ box.set("dawnui.holdgo", v); assert.equal(U.actMs(1000, "go"), 1000, v); }
  U.reset(); assert.deepEqual(all(), [1000, 1000, 1000]);
  U.set("read", 400); assert.equal(css["--hold-read"], "400ms", "the ring on the card fills in the same time (ui/table.css)");
  box.set("dawnui.notice", "abc"); assert.equal(U.get("notice"), 3000);
  U.reset(); assert.deepEqual([...box.keys()], ["dawnui.speed"]);
});

test("the big card's time reaches the director, and goes back to the Speed's own", () => {
  let got; const d = {linger: v => { got = v; }};
  U.set("big", 3000); U.apply(d); assert.equal(got, 3000); U.reset(); U.apply(d); assert.equal(got, null);
});

/* every payment four heroes open in their first turns, with every hand they hold */
function payments(f){
  let n = 0;
  for(const [h, o] of [["bravo", "fai"], ["enigma", "kayo"], ["iyslander", "viserai"], ["prism", "dash"]]) for(const seed of ["a", "b", "c", "d"]){
    const st = deal(h, o, seed);
    for(const c of st.sides[0].hand){ const r = J.reduce(st, {t: "play", uid: c.uid, from: "hand", target: "hero"}, 0); if(r.error || !r.state.pending || r.state.pending.kind !== "pay") continue; n++; f(r.state, c); }
  }
  return n;
}

test("OVER-PITCH: a card is offered while the cost is unpaid and never after; the button says what is wrong", () => {
  let over = 0, taken = 0, last = 0;
  const n = payments(st0 => {
    const need = st0.pending.need, hand = st0.sides[0].hand.filter(c => c.uid !== st0.pending.card.uid);
    /* pitch every pair, in both orders of tapping: the judge takes a pair exactly when one of them alone was not enough */
    for(const a of hand) for(const b of hand) if(a !== b){
      let st = J.reduce(st0, {t: "paySel", uid: a.uid}, 0).state; if(!st || !(st.sides[0].paySel || []).length) continue;
      const row = modelOf(st).hand.find(x => x.card.uid === b.uid), res = st.sides[0].res | 0;
      /* offered exactly when the two have an order in which the first was not enough yet (CR 1.14.3b: the order is the player's) */
      const fits = (a.pitch | 0) + res < need || (b.pitch | 0) + res < need;
      if(b.pitch | 0) assert.equal(row.state, fits ? "ready" : "dim", `need ${need}: ${a.name} (${a.pitch}) then ${b.name} (${b.pitch})`);
      const two = J.reduce(st, {t: "paySel", uid: b.uid}, 0); if(two.error || !(two.state.sides[0].paySel || []).includes(b.uid)) continue;
      const m = modelOf(two.state), why = J.legal(two.state, {t: "payConfirm"}, 0), sum = (a.pitch | 0) + (b.pitch | 0) + res;
      if(sum >= need && fits){ taken++; if(sum > need) last++; assert.equal(why, null, "the last card may overshoot"); assert.match(m.primary.label, /^Play /); }
      if(!fits){ over++; assert.ok(why, "the judge refuses a card nobody needed"); assert.equal(m.primary.label, "Take one back"); assert.ok(m.primary.disabled); }
    }
  });
  assert.ok(n > 10 && over > 10 && taken > 5 && last > 2, `payments ${n}, over ${over}, taken ${taken}, overshoot ${last}`);
});

test("AUTO PITCH picks cards the judge will take, never one too many, and presses nothing", () => {
  let paid = 0;
  const n = payments(st0 => {
    let st = st0; const sent = [];
    U.pitchFor(() => st, a => { sent.push(a.t); const o = J.reduce(st, a, 0); if(!o.error) st = o.state; return o.error; }, 0);
    assert.ok(sent.every(t => t === "paySel"), "it only selects: " + sent);
    assert.ok(st.pending, "the card is still the player's to play or cancel");
    assert.ok(!M.excessNow(st, 0, null), "never more than the cost needs");
    if(J.legal(st, {t: "payConfirm"}, 0) == null) paid++;
  });
  assert.ok(paid >= n * .8, `paid ${paid} of ${n}`);
  /* a payment that is the other seat's, or no payment at all, is left alone */
  assert.equal(U.pitchFor(() => ({pending: {kind: "pay", seat: 1}, sides: []}), () => assert.fail("sent"), 0), 0);
  assert.equal(U.pitchFor(() => ({pending: null}), () => assert.fail("sent"), 0), 0);
});

test("AUTO PASS: only the green Pass, only alone, never the end of a turn, never past a question or an open sheet", () => {
  const pass = {label: "Pass", go: true, act: {t: "pass"}}, ok = {primary: pass};
  assert.equal(U.passes(ok, true), true); assert.equal(U.passes(ok, false), false, "two people: never");
  for(const m of [{primary: {...pass, go: false}}, {primary: {...pass, disabled: true}}, {primary: {label: "End turn", go: true, act: {t: "endTurn"}}}, {primary: null}, null,
    {...ok, over: {}}, {...ok, menu: true}, {...ok, insp: {}}, {...ok, prompted: true}, {...ok, sheet: "log"}]) assert.equal(U.passes(m, true), false, JSON.stringify(m));
  /* over a real game: the primary it would press is always a pass, and at rest on your own turn it is not one */
  assert.equal(U.passes(modelOf(deal("bravo", "fai", "a")), true), false, "your turn is yours to end");
});
