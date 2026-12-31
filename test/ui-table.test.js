/* CRESCENDO's table model (ui/table.js `model`, no browser): what the seat is shown and may tap, from a real deal,
   read only through DawnView.view and DawnJudge.legal. Taps are checked as the ENGINE's answers: a card is "ready"
   exactly when legal(play) is null, a payment opens as the pay state, the cost meter reads the pitch, the primary names
   the play, and the defend / arsenal steps get their own primaries. */
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const W = require("./helpers/extract").loadData();
const ROOT = path.join(__dirname, "..");
const env = { ...W, DAWN_POOL: require("../data/pool.js") };
Object.entries({ DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnView: "view", DawnPriority: "priority", DawnEffects: "effects" })
  .forEach(([k, f]) => { env[k] = require(path.join(ROOT, "engine", f + ".js")); });
const S = require("../ui/session.js"), T = require("../ui/table.js");
const J = env.DawnJudge;

const deal = (hero, foe, seed) => S.deal({ hero, foe, seed, first: 0 }, env).state;
const modelOf = (st, ui) => {
  const me = 0;
  return T.model(env.DawnView.view(st, me), {
    seat: me, holder: J.waitingOn(st), legal: a => J.legal(st, a, me), ui: ui || {},
    defending: env.DawnPriority.canDeclareDefenders(st, me), game: { slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef },
    paySum: J.paySum, art: [null, null], name: i => i === me ? "You" : "Foe",
    /* the table's own readers (ui/table.js ctx, v7.38): the damage step's figure (`judge.linkNow`), each blocker's live value */
    link: vw => vw.pend && vw.pend.total != null ? J.linkNow(vw) : null,
    hitOf: vw => vw.pend && vw.pend.total != null ? vw.pend.total + env.DawnEffects.rxPumpTotal(vw) : null,
    wallOf: sd => env.DawnSparring.wallNow(sd), defOf: uid => J.defValueNow(st, me, uid),
    live: (uid, from) => J.handNow(st, me, uid, from)   /* M6 J24 row: the table's ctx.live */
  });
};
const step = (st, a, seat) => { const o = J.reduce(st, a, seat || 0); assert.strictEqual(o.error, null, JSON.stringify(a) + ": " + o.error); return o.state; };

test("at rest: a hand card is ready exactly when the engine would let it be played; one primary says END TURN", () => {
  const st = deal("iyslander", "viserai", "2"), m = modelOf(st);
  assert.strictEqual(m.primary.label, "End turn");
  assert.ok(m.hand.length === 4 && m.hand.every(h => (h.state === "ready") === (J.legal(st, { t: "play", uid: h.card.uid, from: "hand" }, 0) === null)));
  assert.strictEqual(m.stage.pill, "Action phase");
});

test("a selected card lifts and the primary names the play", () => {
  const st = deal("iyslander", "viserai", "2"), c = modelOf(st).hand.find(h => h.state === "ready").card;
  const m = modelOf(st, { sel: { uid: c.uid, from: "hand" } });
  assert.strictEqual(m.primary.label, "Play " + c.name);
  assert.strictEqual(m.hand.filter(h => h.state === "sel").length, 1);
});

test("a payment: the played card is staged, a pitched card stays on the rail marked pitched (tap again to take it back), the meter fills, the primary waits then plays", () => {
  let st = deal("iyslander", "viserai", "2");
  const hand = modelOf(st).hand.map(h => h.card), c = hand.find(x => x.name === "Look Tuff"), pitch = hand.find(x => x.pitch >= c.cost);
  st = step(st, { t: "play", uid: c.uid, from: "hand" });
  let m = modelOf(st);
  assert.ok(m.pay && m.staged && m.staged.card.uid === c.uid && m.hit.kind === "cost");
  assert.ok(!m.hand.some(h => h.card.uid === c.uid), "the card being played leaves the hand row");
  assert.match(m.primary.label, /^Pitch \d+ more$/); assert.ok(m.primary.disabled);
  st = step(st, { t: "paySel", uid: pitch.uid });
  m = modelOf(st);
  assert.strictEqual(m.hit.have, pitch.pitch); assert.strictEqual(m.you.coins, pitch.pitch);
  assert.strictEqual(m.hand.find(h => h.card.uid === pitch.uid).state, "pitched", "the pitched card stays in place, marked (the centre has no pitch fan any more)");
  assert.strictEqual(m.xtra.length, 0, "while paying the rail is the hand alone (nothing else can be pitched)");
  assert.strictEqual(m.primary.label, "Play " + c.name); assert.deepStrictEqual(m.primary.act, { t: "payConfirm" });
  st = step(st, { t: "payCancel" });
  assert.ok(!modelOf(st).pay, "the cross cancels");
});

test("ONE TAP LESS: an exact pitch asks the table to play the card; no pitch, an over-payment, or an open sheet does not", () => {
  let sawExact = 0, sawOver = 0;
  for(let seed = 1; seed <= 12; seed++){
    const st0 = deal("iyslander", "viserai", String(seed)), hand = modelOf(st0).hand.map(h => h.card), c = hand.find(x => x.cost >= 1 && x.cost <= 3 && J.legal(st0, { t: "play", uid: x.uid, from: "hand" }, 0) == null);
    if(!c) continue;
    const st = step(st0, { t: "play", uid: c.uid, from: "hand" });
    assert.strictEqual(modelOf(st).payAuto, false, "nothing pitched yet");
    for(const x of hand.filter(h => h.uid !== c.uid && J.legal(st, { t: "paySel", uid: h.uid }, 0) == null)){
      const paid = step(st, { t: "paySel", uid: x.uid }), m = modelOf(paid);
      if(x.pitch === c.cost){ sawExact++; assert.strictEqual(m.payAuto, true, "exact"); assert.strictEqual(modelOf(paid, { insp: { card: x } }).payAuto, false, "an open card sheet cancels it"); }
      else if(x.pitch > c.cost){ sawOver++; assert.strictEqual(m.payAuto, false, "over-paid keeps its confirm"); }
      else assert.strictEqual(m.payAuto, false, "under-paid waits");
    }
  }
  assert.ok(sawExact && sawOver, "the seeds offered an exact and an over-payment: " + sawExact + "/" + sawOver);
});

test("QUICK PAY OFF (J131): with the Menu's switch off, an exact pitch keeps the Play button and never plays on its own", () => {
  let saw = 0;
  for(let seed = 1; seed <= 12 && !saw; seed++){
    const st0 = deal("iyslander", "viserai", String(seed)), hand = modelOf(st0).hand.map(h => h.card), c = hand.find(x => x.cost >= 1 && x.cost <= 3 && J.legal(st0, { t: "play", uid: x.uid, from: "hand" }, 0) == null);
    if(!c) continue;
    const st = step(st0, { t: "play", uid: c.uid, from: "hand" });
    const x = hand.find(h => h.uid !== c.uid && h.pitch === c.cost && J.legal(st, { t: "paySel", uid: h.uid }, 0) == null);
    if(!x) continue;
    const paid = step(st, { t: "paySel", uid: x.uid }), me = 0;
    const off = T.model(env.DawnView.view(paid, me), { seat: me, holder: J.waitingOn(paid), legal: a => J.legal(paid, a, me), ui: {}, quickPay: false,
      defending: false, game: { slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef }, paySum: J.paySum, art: [null, null], name: i => i === me ? "You" : "Foe", hitOf: () => null, wallOf: () => 0 });
    assert.strictEqual(modelOf(paid).payAuto, true, "on by default");
    assert.strictEqual(off.payAuto, false, "off: no payment on its own");
    assert.ok(off.primary && off.primary.act && off.primary.act.t === "payConfirm", "off: the Play button confirms");
    saw++;
  }
  assert.ok(saw, "a seed offered an exact payment");
});

test("the opponent's turn: the primary waits and nothing is ready; their hand is a count of backs, never faces", () => {
  let st = deal("iyslander", "viserai", "2");
  st = step(st, { t: "endTurn" });
  for(let i = 0; i < 40 && J.waitingOn(st) === 0 && !st.over; i++){ const a = J.legal(st, { t: "pass" }, 0) === null ? { t: "pass" } : env.DawnSparring.act(st, 0, {}); st = step(st, a); }
  while(!st.over && J.waitingOn(st) === 1){ const a = env.DawnSparring.act(st, 1, {}); if(!a) break; st = step(st, a, 1); if(J.waitingOn(st) === 0) break; }
  const v = env.DawnView.view(st, 0);
  assert.ok(v.sides[1].hand.every(c => c.hidden), "the view hides their hand");
  const m = modelOf(st);
  assert.strictEqual(m.opp.handN, v.sides[1].hand.length);
});

test("permanents group by kind with a count", () => {
  const g = T.permsOf({ board: [{ card: { name: "Runechant" } }, { card: { name: "Runechant" } }, { card: { name: "Sigil" } }] });
  assert.deepStrictEqual(g.map(x => [x.card.name, x.n]), [["Runechant", 2], ["Sigil", 1]]);
});

/* a defend step whose attack's CURRENT power is not its printed power: HIT FOR is the engine's figure, and a blocker moves it */
test("T6: HIT FOR is the engine's current figure (not the printed power), and blocking lowers it by the wall", () => {
  /* seed "6" (v8.18): Dash's seat pitches up to 3 and Kayo's takes 2 at most (SPXPITCH3/SPXTAKE2), which re-routed seed "2".
     seed "7" (v8.30): SPXSTARVE (of two equal walls, block with the card the next turn can spare) re-routed seed "6". */
  let st = deal("kayo", "dash", "7"), seen = null;
  for(let i = 0; i < 400 && !st.over && !seen; i++){
    const w = J.waitingOn(st);
    if(w === 0 && env.DawnPriority.canDeclareDefenders(st, 0) && st.pend && st.pend.total !== st.pend.card.power) seen = st;
    else { const a = env.DawnSparring.act(st, w, {}); if(!a) break; st = step(st, a, w); }
  }
  assert.ok(seen, "no attack with a changed power reached the defend step (the fixture moved)");
  st = seen;
  const printed = st.pend.card.power, now = st.pend.total;
  assert.notStrictEqual(now, printed);
  let m = modelOf(st);
  assert.ok(m.defending && m.stage.ask === "Any blocks?");
  assert.strictEqual(m.hit.eq.p, now, "the ledger's power is the engine's figure, not the printed " + printed);
  assert.strictEqual(m.hit.n, now);
  assert.strictEqual(m.primary.label, "No block");
  const blocker = m.hand.find(h => h.state === "ready");
  assert.ok(blocker, "a card that can block");
  st = step(st, { t: "defend", uid: blocker.card.uid });
  assert.match(modelOf(st).primary.label, /^Waiting for /, "a declaration hands priority to the turn player: the primary says who we wait for");
  st = step(st, { t: "pass" }, 1);                  /* the AI seat passes it back */
  m = modelOf(st);
  assert.strictEqual(m.hit.eq.d, blocker.card.def);
  assert.strictEqual(m.hit.n, Math.max(0, now - blocker.card.def));
  assert.strictEqual(m.primary.label, "Block with 1");
  /* J13 (v7.38): the declared card LEAVES the fan for the wall, badged with its value against this attack */
  assert.strictEqual(m.hand.filter(h => h.state === "blk").length, 0, "the declared card left the hand fan");
  assert.ok(!m.hand.some(h => h.card.uid === blocker.card.uid), "the declared card is not in the fan");
  assert.deepStrictEqual(m.wall.map(c => c.uid), [blocker.card.uid], "it stands in the wall");
  assert.strictEqual(m.wall[0].def, blocker.card.def, "with its value against this attack");
  assert.ok(m.mineWall[blocker.card.uid], "and a tap on it takes the declaration back");
});

test("T9: the arsenal step offers every card and NO ARSENAL until one is selected", () => {
  let st = deal("iyslander", "viserai", "2");
  st = step(st, { t: "endTurn" });
  if(J.waitingOn(st) === 1) st = step(st, { t: "pass" }, 1);
  let m = modelOf(st);
  assert.ok(m.arsStep && m.stage.ask === "Arsenal?");
  assert.strictEqual(m.primary.label, "No arsenal"); assert.deepStrictEqual(m.primary.act, { t: "arsenal", uid: null });
  const c = m.hand[0].card;
  m = modelOf(st, { sel: { uid: c.uid, from: "hand" } });
  assert.strictEqual(m.primary.label, "Set in arsenal"); assert.deepStrictEqual(m.primary.act, { t: "arsenal", uid: c.uid });
  assert.strictEqual(m.hand[0].state, "sel"); assert.ok(m.plateL, "card 0's name-plate is left-aligned");
});

/* ---------- review 2026-11-28 #23: the paying hint ---------- */
test("a payment short of its cost carries the hint (when the player is new to it); a veteran does not", () => {
  let st = deal("iyslander", "viserai", "2");
  const m0 = modelOf(st), c = m0.hand.find(h => h.state === "ready" && h.card.cost > 0);
  if(!c) return;   /* this deal has no costed card to play: the T3 drive covers it */
  st = step(st, { t: "play", uid: c.card.uid, from: "hand" });
  const mk = tip => T.model(env.DawnView.view(st, 0), { seat: 0, holder: J.waitingOn(st), legal: a => J.legal(st, a, 0), ui: {}, tip,
    defending: false, game: { slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef }, paySum: J.paySum, art: [null, null], name: i => i === 0 ? "You" : "Foe", hitOf: () => null, wallOf: () => 0 });
  const m = mk(true);
  assert.equal(m.hit.kind, "cost");
  assert.equal(m.hit.tip, true, "unpaid: the hint shows");
  assert.equal(mk(false).hit.tip, undefined, "a veteran never sees it");
});

/* ---------- v7.28 (user, 2026-11-29): the centre, the rail, the green pass ---------- */
test("the centre carries no lane: a half is its marks, its hand count and its arena (permanents), never equipment or the deck's cards", () => {
  const m = modelOf(deal("iyslander", "viserai", "2"));
  for(const h of [m.you, m.opp]){
    assert.ok(Array.isArray(h.perms));
    for(const k of ["cols", "gy", "arsenal", "fan", "extra"]) assert.ok(!(k in h), "no " + k + " on the centre's half");
  }
});

test("the arena: tokens group by name with a count, an ally stands alone with its life", () => {
  const g = T.permsOf({ board: [{ uid: "t1", card: { name: "Runechant" } }, { uid: "t2", card: { name: "Runechant" } },
    { uid: 7, kind: "ally", life: 3, card: { name: "Swabbie" } }, { uid: 8, kind: "ally", life: 2, card: { name: "Swabbie" } }] });
  assert.deepStrictEqual(g.map(x => [x.card.name, x.n, x.life]), [["Runechant", 2, null], ["Swabbie", 1, 3], ["Swabbie", 1, 2]]);
  assert.strictEqual(g[0].uid, "t1", "a group's tap is its first uid");
});

/* J190 + J564, J565 (a player at a table with Viserai): copies of one card stand together as a fan with their number, close up when the row is
   crowded, and lie on one another only when even that has no room */
test("J564: copies of a card are a fan while the row has room, a closer one when it is crowded, and one card x N only when it is full", () => {
  const sd = { board: ["t1", "t2", "t3"].map(uid => ({ uid, card: { name: "Runechant" } })).concat([{ uid: 7, kind: "ally", life: 3, card: { name: "Swabbie" } }]) };
  const own = T.permsOf(sd, 4);
  assert.deepStrictEqual(own.map(x => [x.uid, x.n, x.uids, x.fan]), [["t1", 1, ["t1"], [0, 3]], ["t2", 1, ["t2"], [1, 3]], ["t3", 1, ["t3"], [2, 3]], [7, 1, [7], undefined]]);
  const M = require("../ui/model.js"), look = (board, fit, o) => { const r = M.arenaOf({board}, fit, o); return [r.full ? "stack" : r.perms.some(x => x.thin) ? "thin" : "fan", r.rows, r.perms.length]; };
  const of = (...ns) => ns.flatMap((n, i) => Array.from({length: n}, (_, k) => ({uid: i + "-" + k, card: {name: "Kind " + i}})));
  assert.deepStrictEqual(look(of(3, 1), 3), ["fan", 1, 4], "three places hold a fan of three and a card");
  assert.deepStrictEqual(look(of(6, 1), 3), ["thin", 1, 7], "crowded: closer, still every one of them");
  assert.deepStrictEqual(look(of(9, 1), 3), ["stack", 1, 2], "full: one card each");
  assert.deepStrictEqual(look(of(9, 1), null), ["stack", 1, 2], "not measured yet");
  assert.deepStrictEqual(look(of(14, 3, 3, 4), 10, {rows: 2}), ["fan", 2, 24]); assert.deepStrictEqual(look(of(1, 1, 1), 10, {rows: 2}), ["fan", 1, 3], "one row used: the Coach may stand in the other");
  assert.deepStrictEqual(look(of(40, 1), 10, {rows: 2}), ["stack", 2, 2], "a fan wider than a row never breaks over two");
  /* a kind keeps together wherever its copies entered, spent ones and other counters apart */
  const mix = [["a", "R"], ["b", "S"], ["c", "R"], ["d", "R", true]].map(([uid, name, spent]) => ({uid, spent, card: {name}}));
  assert.deepStrictEqual(M.arenaOf({board: mix}, 9).perms.map(x => x.uid), ["a", "c", "b", "d"]);
  /* what the sheet draws is what the model counted */
  const css = require("fs").readFileSync(path.join(__dirname, "..", "ui", "change.css"), "utf8"), w = sel => +(css.match(new RegExp("^\\" + sel + "\\{[^}]*--st:calc\\(\\(var\\(--cw-mat\\) \\+ 10px\\)\\*(\\.\\d+)\\)", "m")) || [])[1];
  assert.deepStrictEqual([w(".fan"), w(".fan\\.thin")], M.STRIP);
});

test("the rail's extra playables: the arsenal and the weapon join the hand, each lit exactly when the judge allows its route", () => {
  let st = deal("dash", "viserai", "1");
  /* put a card in the arsenal the engine's own way: end the turn, set one, then play on to our next action phase */
  st = step(st, { t: "endTurn" });
  if(J.waitingOn(st) === 1) st = step(st, { t: "pass" }, 1);
  const set = st.sides[0].hand[0];
  st = step(st, { t: "arsenal", uid: set.uid });
  for(let i = 0; i < 400 && !st.over && !(st.turnPlayer === 0 && st.phase === "action" && J.waitingOn(st) === 0 && !(st.chain || []).length); i++){
    const w = J.waitingOn(st); const a = env.DawnSparring.act(st, w, {}); if(!a) break; st = step(st, a, w);
  }
  assert.ok(st.sides[0].arsenal, "the arsenal survived to our turn (the fixture moved)");
  const m = modelOf(st);
  const ars = m.xtra.find(x => x.from === "arsenal"), wpn = m.xtra.find(x => x.tag === "Weapon" && x.from === "gear");
  assert.ok(ars && ars.card.uid === st.sides[0].arsenal.uid, "the arsenal is on the rail");
  assert.strictEqual(ars.state === "ready", J.legal(st, { t: "play", uid: ars.card.uid, from: "arsenal" }, 0) === null);
  assert.ok(wpn, "the weapon's swing is on the rail");
  assert.strictEqual(wpn.state === "ready", J.legal(st, { t: "activate", uid: wpn.card.uid }, 0) === null);
  /* selecting a route names it on the primary */
  const ready = m.xtra.find(x => x.state === "ready");
  if(ready){
    const m2 = modelOf(st, { sel: { uid: ready.card.uid, from: ready.from } });
    assert.strictEqual(m2.primary.label, (ready.verb || "Play ") + ready.card.name);
    assert.deepStrictEqual(m2.primary.play.a, ready.a);
  }
});

test("the green pass: a pass-like primary is green exactly when the judge lists no other move", () => {
  const st = deal("iyslander", "viserai", "2");
  const mk = moves => T.model(env.DawnView.view(st, 0), { seat: 0, holder: J.waitingOn(st), legal: a => J.legal(st, a, 0), ui: {},
    defending: false, game: { slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef }, paySum: J.paySum, art: [null, null], name: i => i === 0 ? "You" : "Foe",
    hitOf: () => null, wallOf: () => 0, moves });
  const real = mk(() => J.moves(st, 0));
  assert.strictEqual(real.primary.label, "End turn");
  assert.strictEqual(!!real.primary.go, J.moves(st, 0).length === 0);
  assert.ok(J.moves(st, 0).length > 0 && !real.primary.go, "this deal has plays: not green");
  const none = mk(() => []);
  assert.ok(none.primary.go && / go$/.test(none.primary.cls), "nothing else to do: green");
});

/* ALPHA M4 THE CHANNEL (docs/ALPHA.md §1, user 2026-12-03/04): the primary says how long it must be held (`hold`, ms). ONE reader decides a
   pass's weight: does the judge list a move besides passing (`ctx.moves`). A pass with plays left is 1.5 s (J33) and purple; with none, 0.5 s and
   green; a play, a block, a payment, the arsenal, the pitch order 1 s; Close and a disabled primary are taps. The two-tap arming is gone. */
test("M4: the channel — every pass is 1 s (J45), purple with plays, green with none; a play 1 s; Close a tap; no two-tap arming", () => {
  const st = deal("iyslander", "viserai", "2");
  const mk = (moves, ui) => T.model(env.DawnView.view(st, 0), { seat: 0, holder: J.waitingOn(st), legal: a => J.legal(st, a, 0), ui: ui || {},
    defending: false, game: { slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef }, paySum: J.paySum, art: [null, null], name: i => i === 0 ? "You" : "Foe",
    hitOf: () => null, wallOf: () => 0, moves });
  const real = mk(() => J.moves(st, 0));
  assert.ok(J.moves(st, 0).length > 0, "the fixture has plays");
  assert.strictEqual(real.primary.label, "End turn");
  assert.strictEqual(real.primary.hold, 1000, "a pass while the judge lists a play: 1 s (J45; was 1.5 s, J33)");
  assert.strictEqual(real.primary.sub, "Next: arsenal · Viserai’s turn", "J45: End turn says what comes next; J54: and names the arsenal step it will offer (P19: in place of 'End phase', so the line fits)");
  const st2 = { ...st, sides: st.sides.map((sd, i) => i === 0 ? { ...sd, hand: [] } : sd) };
  const empty = T.model(env.DawnView.view(st2, 0), { seat: 0, holder: J.waitingOn(st2), legal: a => J.legal(st2, a, 0), ui: {},
    defending: false, game: { slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef }, paySum: J.paySum, art: [null, null], name: i => i === 0 ? "You" : "Foe",
    hitOf: () => null, wallOf: () => 0, moves: () => [] });
  assert.strictEqual(empty.primary.sub, "Next: End phase · their turn", "J54: no card to set, no arsenal step named (P19: 'Viserai’s turn' would run the line past 30 characters)");
  /* P19 (REVIEW-5 #6): a foe name that would run the line past 30 characters becomes "their turn" (the 11 px line is never cut) */
  { const st3 = { ...st, sides: st.sides.map((sd, i) => i === 1 ? { ...sd, name: "Teklovossen, Esteemed Magnate" } : sd) };
    const long = T.model(env.DawnView.view(st3, 0), { seat: 0, holder: J.waitingOn(st3), legal: a => J.legal(st3, a, 0), ui: {},
      defending: false, game: { slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef }, paySum: J.paySum, art: [null, null], name: i => i === 0 ? "You" : "Foe",
      hitOf: () => null, wallOf: () => 0, moves: () => J.moves(st3, 0) });
    assert.strictEqual(long.primary.sub, "Next: arsenal · their turn", "a long name gives way, the arsenal stays");
    assert.ok(long.primary.sub.length <= 30); }
  /* v9.15: a hero has ONE name on the table, its first word, as the bout over it says; a card keeps everything before its comma */
  assert.deepEqual(["Lyath Goldmane, Vile Savant", "Gravy Bones, Shipwrecked Looter", "Fai, Rising Rebellion"].map(T.heroName || require("../ui/model.js").heroName), ["Lyath", "Gravy", "Fai"]);
  assert.ok(real.primary.careful && / careful$/.test(real.primary.cls), "and purple");
  const none = mk(() => []);
  assert.strictEqual(none.primary.hold, 1000, "a pass with nothing else to do: 1 s too (J45, user 2026-12-11; was 0.5 s)");
  assert.ok(none.primary.go && !none.primary.careful, "and green");
  const c = real.hand.find(h => h.state === "ready").card, sel = mk(() => J.moves(st, 0), { sel: { uid: c.uid, from: "hand" } });
  assert.strictEqual(sel.primary.hold, 1000, "a play: 1 s");
  const ins = mk(() => J.moves(st, 0), { insp: { card: c, where: "x" } });
  assert.ok(ins.primary.close && !ins.primary.hold, "Close is a tap");
  const was = mk(() => J.moves(st, 0), { armed: true });
  assert.strictEqual(was.primary.label, "End turn", "no arming: the label never asks for a second tap");
  assert.ok(!/armed/.test(was.primary.cls));
  /* the payment's confirm is a play-weight channel */
  const lt = real.hand.map(h => h.card).find(x => x.name === "Look Tuff");
  const pst = J.reduce(st, { t: "play", uid: lt.uid, from: "hand" }, 0).state, pitch = pst.sides[0].hand.find(x => x.pitch >= lt.cost);
  const paid = J.reduce(pst, { t: "paySel", uid: pitch.uid }, 0).state;
  const pm = T.model(env.DawnView.view(paid, 0), { seat: 0, holder: J.waitingOn(paid), legal: a => J.legal(paid, a, 0), ui: {}, defending: false,
    game: { slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef }, paySum: J.paySum, art: [null, null], name: i => i === 0 ? "You" : "Foe", hitOf: () => null, wallOf: () => 0, moves: () => J.moves(paid, 0) });
  assert.deepStrictEqual(pm.primary.act, { t: "payConfirm" });
  assert.strictEqual(pm.primary.hold, 1000, "confirming a payment: 1 s");
});

/* TESTER REPORT J6 (2026-11-30, v7.30): "Rally the Coast Guard's instant ability should be active". The deal and the 35 actions are the
   report's own replay recipe (tools/reports.js): Kayo has blocked Rune Flash with Rally the Coast Guard, and the judge allows its
   "Once per Turn Instant - Discard a card: This gets +3{d}" — but once blocks are declared the card stands in the WALL, not the hand,
   and a wall card only opened the inspector. Now it lights, the tap selects it and the primary names it; spent, it goes dark. */
/* uids renumbered at v7.76 (a deck is numbered after its shuffle): the same deal, the same cards — mapped, not re-recorded */
const J6 = [[{t:"play",uid:57,from:"hand"},1],[{t:"endTurn"},1],[{t:"pass"},0],[{t:"arsenal",uid:56},1],[{t:"play",uid:4,from:"hand"},0],
  [{t:"paySel",uid:2},0],[{t:"paySel",uid:1},0],[{t:"payConfirm"},0],[{t:"pass"},0],[{t:"pass"},1],[{t:"defend",uid:102},1],[{t:"defend",uid:103},1],
  [{t:"pass"},0],[{t:"defend",uid:104},1],[{t:"pass"},0],[{t:"defend",uid:61},1],[{t:"pass"},0],[{t:"pass"},1],[{t:"pass"},0],[{t:"pass"},1],
  [{t:"pass"},0],[{t:"pass"},1],[{t:"pass"},0],[{t:"pass"},1],[{t:"endTurn"},0],[{t:"pass"},1],[{t:"arsenal",uid:3},0],
  [{t:"play",uid:58,from:"hand",target:"hero"},1],[{t:"pass"},1],[{t:"pass"},0],[{t:"pass"},1],[{t:"defend",uid:5},0],[{t:"pass"},1],[{t:"pass"},0],[{t:"pass"},1]];
test("J6: a blocker in the wall whose ability the judge allows lights, selects, and the primary activates it; spent, it is dark", () => {
  let st = S.deal({ hero: "kayo", foe: "viserai", seed: "922838278", first: 1 }, env).state;
  for(const [a, s] of J6) st = step(st, a, s);
  const rally = st.sides[0].hand.find(c => c.uid === 5);
  assert.ok(rally && rally.name === "Rally the Coast Guard" && (st.sides[0].blockH || []).includes(5), "the fixture: Rally is blocking");
  assert.strictEqual(J.legal(st, { t: "activate", from: "hand", uid: 5 }, 0), null, "the fixture: the judge allows the ability");
  const m = modelOf(st);
  assert.ok(m.wall.some(c => c.uid === 5), "Rally stands in the wall");
  assert.ok(!m.hand.some(h => h.card.uid === 5), "…not in the hand");
  assert.strictEqual(m.wallAct[5], "ready", "and it lights");
  const ms = modelOf(st, { sel: { uid: 5, from: "hand" } });
  assert.strictEqual(ms.wallAct[5], "sel");
  assert.strictEqual(ms.primary.label, "Activate Rally the Coast Guard");
  assert.deepStrictEqual(ms.primary.play.a, { t: "activate", from: "hand", uid: 5 });
  /* activated and paid (the discard), it is once per turn: dark again */
  st = step(st, { t: "activate", from: "hand", uid: 5 });
  const d = st.sides[0].hand.find(c => c.uid !== 5 && !(st.sides[0].blockH || []).includes(c.uid));
  st = step(st, { t: "discost", uid: d.uid });
  while(st.pending && st.pending.kind === "pay") st = step(st, { t: "payConfirm" });
  assert.notStrictEqual(J.legal(st, { t: "activate", from: "hand", uid: 5 }, 0), null, "the fixture: spent for the turn");
  assert.ok(!modelOf(st).wallAct[5], "spent: it does not light");
});

test("the end phase's pitch order: the stage asks, the primary is Done, the hand rests (judge `pitchFor`, CR 4.4.3c)", () => {
  let st = S.deal({ hero: "iyslander", foe: "viserai", seed: "2", first: 0, askPitch: true }, env).state;
  const sd = st.sides[0], two = [];
  for(const c of sd.hand) if(two.length < 2 && !two.some(p => p.name === c.name && p.pitch === c.pitch)) two.push(c);
  const sides = st.sides.slice(); sides[0] = { ...sd, hand: sd.hand.filter(c => !two.includes(c)), pitch: two }; st = { ...st, sides };
  assert.notStrictEqual(modelOf(st).pitchStep, true, "mid-turn: no pitch step");
  st = step(st, { t: "endTurn" });
  for(let i = 0; i < 20 && st.pitchFor == null; i++){ const w = J.waitingOn(st);
    st = step(st, st.arsenalFor === w ? { t: "arsenal", uid: null } : env.DawnSparring.act(st, w, {}), w); }
  assert.strictEqual(st.pitchFor, 0, "the fixture: seat 0 is asked");
  const m = modelOf(st);
  assert.strictEqual(m.pitchStep, true);
  assert.strictEqual(m.stage.ask, "Pitch order?");
  assert.strictEqual(m.primary.label, "Done"); assert.strictEqual(m.primary.pitchDone, true);
  assert.ok(m.hand.every(h => h.state === "idle"), "nothing in the hand is offered while the order is asked");
});

/* J19 (Alpha M3): THE TARGET CHOOSER. With an ally in the foe's arena a selected ATTACK carries the judge's targets (hero first), the
   chosen one rides on the primary's action as `judge.targetSpec`, and the primary names the ally; with no ally, no chooser and no
   target on the action. A non-attack never offers one. Sabotage: drop `targets` from the model and the first assertion fails. */
test("J19: an attack offers its targets only when the foe has an ally; the chosen one rides on the action and the judge accepts it", () => {
  const Hj = require("./helpers/judged.js"); Hj.db();
  const swab = Hj.card("Swabbie", 2);
  let st = deal("dash", "viserai", "1");
  const me = 0, tOf = (a, card) => {
    const T = J.targets(st, 1 - me, null); if(T.length < 2) return null;
    if(!(a.t === "play" && require("../engine/parser.js").isAttack(card))) return null;
    return T.map(t => ({spec: J.targetSpec(t), kind: t._target.kind, name: t._target.kind === "hero" ? "Viserai" : t.name, life: t._life, open: t._target.kind === "hero"}));
  };
  const mOf = ui => T.model(env.DawnView.view(st, me), {
    seat: me, holder: J.waitingOn(st), legal: a => J.legal(st, a, me), ui: ui || {}, targets: tOf,
    defending: false, game: { slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef },
    paySum: J.paySum, art: [null, null], name: i => i === me ? "You" : "Foe", hitOf: () => null, wallOf: () => 0 });
  const atk = mOf().hand.find(h => h.state === "ready" && require("../engine/parser.js").isAttack(h.card));
  assert.ok(atk, "the fixture needs a playable attack in hand");
  const sel = { uid: atk.card.uid, from: "hand" };
  assert.strictEqual(mOf({ sel }).targets, null, "no ally: no chooser");
  assert.strictEqual(mOf({ sel }).primary.play.a.target, undefined, "no ally: the action carries no target");
  st = { ...st, sides: st.sides.map((sd, i) => i === 1 ? { ...sd, board: [...(sd.board || []), { card: swab, kind: "ally", uid: "ally-sw", spent: false, life: 3 }] } : sd) };
  let m = mOf({ sel });
  assert.ok(m.targets && m.targets.length === 2, "an ally: hero + ally");
  assert.deepStrictEqual(m.targets.map(t => [t.kind, t.on]), [["hero", true], ["ally", false]], "a new selection starts on the hero");
  assert.strictEqual(m.primary.play.a.target, "hero");
  m = mOf({ sel, tgt: { uid: sel.uid, spec: "ally-sw" } });
  assert.deepStrictEqual(m.targets.map(t => t.on), [false, true]);
  assert.strictEqual(m.primary.label, "Attack Swabbie");
  assert.strictEqual(m.primary.play.a.target, "ally-sw");
  assert.strictEqual(J.legal(st, m.primary.play.a, me), null, "the judge accepts the ally as the attack's target");
  assert.ok(m.targets.every(t => t.ok), "each chip is lit exactly when the judge allows that target");
  /* a choice made for ANOTHER selection does not carry over */
  m = mOf({ sel, tgt: { uid: "someone-else", spec: "ally-sw" } });
  assert.strictEqual(m.primary.play.a.target, "hero");
  /* a non-attack (a weapon-less, attack-less selection) never asks */
  const non = mOf().hand.find(h => h.state === "ready" && !require("../engine/parser.js").isAttack(h.card));
  if(non) assert.strictEqual(mOf({ sel: { uid: non.card.uid, from: "hand" } }).targets, null, "a non-attack has no target");
});

/* J15 (Alpha M5): "Damage step and resolution step don't show hit for correctly". Before the damage step the stage forecasts (power minus
   the wall); once the damage step has dealt it, the stage says what LANDED (`pend.dealt`, after prevention) as "Dealt". Self-play reaches
   both sides of that line; the drill asks the model at each. Sabotage: drop the dealt branch and the resolution-step assertion fails. */
test("J15: before the damage the stage forecasts; after it, it says what was dealt", () => {
  let st = deal("kayo", "dash", "1"), before = 0, after = 0;
  for(let i = 0; i < 600 && !st.over && (before < 2 || after < 2); i++){
    if(st.pend && J.waitingOn(st) === 0){
      const m = modelOf(st);
      if(st.pend.dealt == null && m.hit && m.hit.kind === "hit"){ assert.ok(!m.hit.dealt, "a forecast is not marked dealt"); before++; }
      if(st.pend.dealt != null && (st.step === "damage" || st.step === "resolution")){
        assert.ok(m.hit && m.hit.dealt, "after the damage the stage says Dealt (" + st.step + ")");
        assert.strictEqual(m.hit.n, Math.max(0, st.pend.dealt), "the dealt figure is the engine's");
        assert.ok(!m.hit.eq, "no forecast ledger once it has landed");
        after++;
      }
    }
    const w = J.waitingOn(st), a = env.DawnSparring.act(st, w, {}); if(!a) break;
    st = step(st, a, w);
  }
  assert.ok(before >= 2 && after >= 2, `self-play reached both sides (forecast ${before}, dealt ${after})`);
});

/* ALPHA §5: THE OPPONENT'S HAND COUNT LAGGED — mid-payment the card being played and the cards pitched are still in the hand array
   (the AI pays one action a tick), so their backs stood after the cards had gone. The count leaves both out. */
test("§5: the opponent's hand count leaves out the card being paid for and the cards pitched", () => {
  let st = deal("iyslander", "viserai", "7"), seen = null;
  for(let i = 0; i < 600 && !st.over && !seen; i++){
    const w = J.waitingOn(st), a = env.DawnSparring.act(st, w, {}); if(!a) break; st = step(st, a, w);
    const p = st.pending, o = st.sides[1];
    if(p && p.kind === "pay" && p.seat === 1 && (o.paySel || []).length && o.hand.some(c => c.uid === p.card.uid)) seen = st;
  }
  assert.ok(seen, "no state with the AI mid-payment, its card in hand and a card pitched (the fixture moved)");
  const o = seen.sides[1], spent = new Set([...(o.paySel || []), seen.pending.card.uid]);
  const want = o.hand.filter(c => !spent.has(c.uid)).length;
  assert.ok(want < o.hand.length - 1, "the fixture discriminates: at least two spent cards are still in the array");
  assert.strictEqual(modelOf(seen).opp.handN, want);
});

/* J53 (tester 2026-12-12): the foe's declared defenders from hand (`blockH`) stay in its hand array until the chain closes, but they
   stand in the wall — four backs showed for a two-card hand at Dorinthea's reaction step. The count leaves them out. */
test("J53: the opponent's hand count leaves out its declared defenders", () => {
  let st = deal("dorinthea", "viserai", "3"), seen = null;
  for(let i = 0; i < 900 && !st.over && !seen; i++){
    const w = J.waitingOn(st), a = env.DawnSparring.act(st, w, {}); if(!a) break; st = step(st, a, w);
    const o = st.sides[1];
    if(st.turnPlayer === 0 && (o.blockH || []).length && o.hand.some(c => o.blockH.indexOf(c.uid) >= 0)) seen = st;
  }
  assert.ok(seen, "no state with the AI's hand defenders declared and still in its hand array (the fixture moved)");
  const o = seen.sides[1], blk = new Set(o.blockH);
  const want = o.hand.filter(c => !blk.has(c.uid)).length;
  assert.ok(want < o.hand.length, "the fixture discriminates: a declared defender is still in the array");
  assert.strictEqual(modelOf(seen).opp.handN, want);
});

/* ALPHA §5: REORDER YOUR HAND — the order is the viewer's own (`ui.order`), a card it does not name keeps the deal's order, after */
test("§5: ui.order reorders the hand fan; an unnamed card keeps its place after the named ones", () => {
  const st = deal("iyslander", "viserai", "2"), base = modelOf(st).hand.map(h => h.card.uid);
  assert.ok(base.length >= 3, "a hand to reorder");
  const rev = base.slice().reverse();
  assert.deepStrictEqual(modelOf(st, {order: rev}).hand.map(h => h.card.uid), rev);
  const part = [base[2], base[0]];
  assert.deepStrictEqual(modelOf(st, {order: part}).hand.map(h => h.card.uid), [base[2], base[0], ...base.filter(u => !part.includes(u))]);
});

/* J32 (tester, Iyslander, v7.34): "Weapon ability shows up twice — once as an attack, which it is not". The rail keyed its SWING tile on the
   card's TYPE, and the Crucible of Aetherweave is a Weapon that prints no weapon attack, so a bare-uid "Attack with" tile appeared beside the
   ability tile — and `legal` reads a bare uid on a non-swinging piece AS the ability, so both lit for the one ability. A census over every
   hero's opening gear: a swing tile only on a piece that prints a weapon attack (`parser.isWeapon`), no two tiles name one legal move, and
   `judge.moves` lists each move once. */
test("J32: a swing tile only on a piece that prints a weapon attack; every hero's rail names each move once", () => {
  const P = require("../engine/parser.js");
  let crucible = 0, swings = 0;
  for(const h of W.HEROES){
    const st = deal(h.k, h.k === "viserai" ? "kayo" : "viserai", "j32");
    const m = modelOf(st);
    const gear = new Map((st.sides[0].gear || []).map(g => [g.uid, g]));
    for(const x of m.xtra.filter(x => x.from === "gear" && /^Attack/.test(x.verb || ""))){
      swings++;
      assert.ok(P.isWeapon(gear.get(x.card.uid)), h.k + ": " + x.card.name + " has a swing tile but prints no weapon attack");
    }
    const keys = m.xtra.filter(x => x.state === "ready").map(x => JSON.stringify(x.a));
    assert.strictEqual(new Set(keys).size, keys.length, h.k + ": two ready tiles carry one action");
    const mv = J.moves(st, 0).map(a => JSON.stringify(a));
    assert.strictEqual(new Set(mv).size, mv.length, h.k + ": moves repeats a move");
    for(const a of J.moves(st, 0)) if(a.t === "activate" && typeof a.uid === "number" && gear.has(a.uid))
      assert.ok(P.isWeapon(gear.get(a.uid)) || !gear.get(a.uid).powCard, h.k + ": moves lists the bare uid of an ability-only piece (" + gear.get(a.uid).name + ")");
    const cru = [...gear.values()].find(g => g.name === "Crucible of Aetherweave");
    if(cru){ crucible++;
      const tiles = m.xtra.filter(x => String(x.card.uid).replace(/^gp/, "") === String(cru.uid));
      assert.strictEqual(tiles.length, 1, "the Crucible is ONE tile (its ability): " + tiles.map(x => x.verb + x.card.name).join(", "));
      assert.strictEqual(tiles[0].a.uid, "gp" + cru.uid);
    }
  }
  assert.ok(crucible >= 1, "no hero carried the Crucible: the census missed the reported piece");
  assert.ok(swings >= 5, "only " + swings + " swing tiles were seen: the census measured nothing");
});

/* ALPHA M6, THE J24 ROW ("printed vs live", docs/ALPHA.md §8): a hand card stamped its PRINTED cost and power while the payment asks
   `effCost` and the attack swings for `effPowerNow` — Rune Flash's discount, Amplify the Arknight's, a Gloomblade's pump, Phoenix
   Flame's. The table now carries `judge.handNow` on every hand item and the stamp draws it, ringed up/dn when it is not the printed
   one. Driven through real games for every hero: each hand item's live pair is the judge's, its stamps show it, and both a cost and a
   power that differ from print were actually seen (or the census measured nothing). */
test("M6 J24: a hand card's cost and power stamps are the judge's live numbers (handNow), marked when they differ from print", () => {
  const K = require("../ui/card.js");
  const seen = {cost: 0, pow: 0}; let items = 0;
  W.HEROES.forEach((h, k) => {
    let st = deal(h.k, W.HEROES[(k + 3) % W.HEROES.length].k, "m6");
    for(let i = 0; i < 400 && !st.over; i++){
      if(i % 7 === 0){
        const m = modelOf(st);
        for(const x of m.hand){
          const l = J.handNow(st, 0, x.card.uid, "hand"); items++;
          assert.deepStrictEqual(x.live, l, h.k + ": " + x.card.name + " carries the judge's live pair");
          const sm = Object.fromEntries(K.stamps(x.card, "hand", x.def, null, x.live).map(s => [s[0], s]));
          if(l && l.cost != null){ assert.strictEqual(+sm.cost[1], l.cost, x.card.name + " stamps its live cost");
            if(l.cost !== +x.card.cost){ seen.cost++; assert.strictEqual(sm.cost[2], l.cost > +x.card.cost ? "up" : "dn"); } else assert.strictEqual(sm.cost[2], undefined); }
          if(l && l.power != null){ assert.strictEqual(+sm.pow[1], l.power, x.card.name + " stamps its live power");
            if(l.power !== +x.card.power){ seen.pow++; assert.strictEqual(sm.pow[2], l.power > +x.card.power ? "up" : "dn"); } }
        }
      }
      const w = J.waitingOn(st), a = env.DawnSparring.act(st, w, {}); if(!a) break;
      const r = J.reduce(st, a, w); if(r.error) break; st = r.state;
    }
  });
  assert.ok(items > 300, "only " + items + " hand items were looked at");
  assert.ok(seen.cost > 0 && seen.pow > 0, "a live cost AND a live power different from print were never seen: " + JSON.stringify(seen));
});

/* J34 (tester 2026-12-05): "the player with priority should be highlighted or flashing at the health bar, and the button even more
   obvious". The seat the table waits on (`ctx.holder`) wears `prio` on its bout side; the primary wears it only while the move is yours. */
test("J34: priority — the holder's bout side glows; the primary breathes only on your priority", () => {
  const st = deal("iyslander", "viserai", "2");
  const mk = holder => T.model(env.DawnView.view(st, 0), { seat: 0, holder, legal: a => J.legal(st, a, 0), ui: {},
    defending: false, game: { slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef }, paySum: J.paySum, art: [null, null], name: i => i === 0 ? "You" : "Foe",
    hitOf: () => null, wallOf: () => 0, moves: () => J.moves(st, 0) });
  const mine = mk(0), theirs = mk(1);
  assert.deepStrictEqual(mine.bout.map(b => !!b.prio), [true, false], "your priority: your bar");
  assert.ok(mine.primary.prio && !mine.primary.disabled, "your priority: the primary breathes");
  assert.deepStrictEqual(theirs.bout.map(b => !!b.prio), [false, true], "their priority: their bar");
  assert.ok(!theirs.primary.prio, "their priority: the primary is still");
});

/* J45 (user, 2026-12-11: "add descriptions as to what phase will be next"): the pass button's "Next: …" line is ASKED OF THE ENGINE here — at every
   pass of seat 0 in an AI-played game, both seats pass and the judge's next state must be what the line named (a layer resolved, the step it
   names, the chain closed, the turn ended). */
test("J45: the pass button's Next line is what the judge does when both seats pass", () => {
  const SPA = env.DawnSparring;
  let st = deal("gravy", "bravo", "7"), seen = new Set(), checked = 0;
  for(let i = 0; i < 900 && !st.over && st.turn <= 6; i++){
    const h = J.waitingOn(st);
    if(h === 0){
      const m = modelOf(st), p = m.primary, sub = p.sub;
      if(sub && p.act && (p.act.t === "pass" || p.act.t === "endTurn")){
        let n = J.reduce(st, p.act, 0); assert.strictEqual(n.error, null, sub + ": " + n.error);
        let s2 = n.state;
        if(J.waitingOn(s2) === 1 && J.legal(s2, {t: "pass"}, 1) == null && (s2.stack || []).length === (st.stack || []).length && s2.step === st.step && s2.turn === st.turn)
          s2 = J.reduce(s2, {t: "pass"}, 1).state;
        const what = p.next, was = (st.stack || []).length, now = (s2.stack || []).length;
        if(/ resolves$/.test(what)) assert.ok(now < was, sub + ": the stack did not resolve (" + was + " -> " + now + ")");
        else if(/ block(s)?$/.test(what)) assert.strictEqual(s2.step, "defend", sub);
        else if(/^(Reaction|Damage|Resolution) step$/.test(what)) assert.strictEqual(s2.step, what.split(" ")[0].toLowerCase(), sub);
        else if(what === "the chain closes") assert.ok(!(s2.chain || []).length && s2.step === "layer", sub + ": the chain is still open (" + s2.step + ")");
        else if(/^(End phase|arsenal) · /.test(what)) assert.ok(s2.phase === "end" || s2.turn !== st.turn, sub + ": the turn did not end (" + s2.phase + ")");
        else assert.fail("an unknown Next line: " + sub);
        seen.add(what.replace(/^.* resolves$/, "resolves").replace(/^(End phase|arsenal) · .*/, "end")); checked++;
      }
    }
    const a = SPA.act(st, h); st = step(st, a, h);
  }
  assert.ok(checked >= 20, "too few passes checked (" + checked + ")");
  ["resolves", "Reaction step", "Damage step", "Resolution step", "the chain closes", "end"].forEach(k => assert.ok(seen.has(k), "never saw a Next line of kind " + k + " (" + [...seen] + ")"));
});

/* V6 (the match-up look-back): "PLAY MAGE MASTER BOOT…", "Next: Blossom of Spring — ability re…", "Flat Trackers’s ability", and "Boardcost · Gold". Over
   whole games: no button line is longer than its box holds, and no question is asked in the engine's own names */
test("V6: what the buttons say fits and is said in words, over whole games", () => {
  const SPA = env.DawnSparring, PN = env.DawnUIPanels || require("../ui/panels.js"), NAMES = /cost\b.*·|abtarget|addpay|discost|undefined|null|· none/i; let subs = 0, abil = 0;
  for(const [a, b, s] of [["boltyn", "iyslander", "k2"], ["dorinthea", "gravy", "k6"]]){ let st = deal(a, b, s);
    for(let i = 0; i < 700 && !st.over && st.turn <= 5; i++){ const h = J.waitingOn(st), m = modelOf(st), p = m.primary;
      if(p.sub && p.next){ subs++; assert.ok(p.sub.length <= 38, p.sub); assert.ok(!/ — (ability|hero power)|s’s /.test(p.sub), p.sub); if(/ability/.test(p.sub)) abil++; }
      assert.ok(!/ — (ability|hero power)/i.test(p.label), p.label); if(p.label.length > 20) assert.match(p.cls, /fit15/, p.label);
      st = step(st, SPA.act(st, h), h); } }
  assert.ok(subs > 40 && abil > 2, subs + " lines, " + abil + " of an ability");
  /* every question the options sheet can put, each with a hand card, and the one way to say no */
  const c = {uid: 5, name: "Big Blue Sky"}, v = k => ({sides: [{hand: [c], gear: [], board: [], grave: [], banish: [], soul: []}, {}], pending: {kind: k, seat: 0, card: {uid: 9, name: "Burn Up // Shock"}}});
  const no = {charge: "Don’t charge", fuse: "Don’t fuse", bancost: "Don’t pay it"};
  for(const k of ["boost", "addPay", "charge", "fuse", "bancost", "discost", "soulcost", "boardcost", "usurp", "abtarget", "split"]){
    const s = PN.sheetOf(v(k), {seat: 0, legal: x => x.uid === null && !no[k] ? "no" : null, coach: false}), ls = s.items.map(x => x.label);
    assert.ok(s.hint && ls.length >= 1 && ls.every(l => !NAMES.test(l) && !l.toLowerCase().startsWith(k + " ·")), k + ": " + ls); assert.equal(new Set(ls).size, ls.length, k + " says the same thing twice: " + ls);
    if(no[k]) assert.deepEqual(ls.filter(l => /^Don’t/.test(l)), [no[k]], k + ": " + ls); }
  assert.deepEqual(PN.sheetOf(v("split"), {seat: 0, legal: () => null, coach: false}).items.map(x => x.label), ["Play Burn Up", "Play Shock", "Both halves"]);
});

/* T12 A + B (J45 + J43, CEO default 2026-12-16): the chain rail numbers what is ON the chain — the combat chain's links, then the stack's
   layers not already standing as a link — and names the stack's top as resolving first; the priority band points at the judge's holder,
   brass when nobody holds. Asked of the engine at every state of an AI-played game. */
test("T12: the chain rail counts the chain and the stack; the band points at the holder", () => {
  const SPA = env.DawnSparring;
  let st = deal("gravy", "bravo", "7"), rails = 0, stacked = 0, rests = 0, bands = {up: 0, down: 0};
  for(let i = 0; i < 900 && !st.over && st.turn <= 6; i++){
    const h = J.waitingOn(st), m = modelOf(st), v = env.DawnView.view(st, 0);
    const ids = new Set((v.chainCards || []).map(e => (e.card || e).uid));
    const want = (v.chainCards || []).length + (v.stack || []).filter(e => e.card && !ids.has(e.card.uid)).length;
    if(m.crail){
      rails++;
      assert.strictEqual(m.crail.items.length, want, "the rail's count is the chain plus the stack");
      assert.ok(want >= 2, "a rail of one");
      m.crail.items.forEach((x, k) => assert.strictEqual(x.n, k + 1));
      assert.strictEqual(m.crail.items.filter(x => x.isNew).length, 1);
      assert.deepStrictEqual(m.crail.items.filter(x => !x.old).map(x => x.n), m.crail.items.slice(-3).map(x => x.n), "the newest three are not old: a narrow phone shows them alone (J397)");
      const top = (v.stack || [])[(v.stack || []).length - 1];
      if(top && top.card && !ids.has(top.card.uid) && h != null){ stacked++;
        assert.strictEqual(m.crail.note, want + " resolves first");
        assert.strictEqual(m.crail.items[want - 1].mine, top.seat === 0, "the top layer's colour is its player's"); }
    } else if(m.chain && !m.chain.lone) assert.ok(want < 2, "a chain of " + want + " with no rail");
    if(m.band){
      if(h == null) assert.ok(m.band.brk);
      else { assert.strictEqual(!!m.band.up, h !== 0, "the band points at the holder"); bands[m.band.up ? "up" : "down"]++; }
    }
    /* V2: ONE CUE at every state: the band while a chain stands, the same plate at rest; the lit half is the holder's */
    if(m.pay) assert.strictEqual(m.cue, null); else if(m.band) assert.strictEqual(m.cue, m.band);
    else if(h != null){ rests++; assert.ok(m.cue && m.cue.rest); assert.strictEqual(m.cue.up, h !== 0); assert.match(m.cue.word, h === 0 ? /^Your move$/ : /'s move$/); }
    assert.strictEqual(m.lit, h);
    const a = SPA.act(st, h); st = step(st, a, h);
  }
  assert.ok(rails >= 5 && stacked >= 1, "too few rails seen (" + rails + ", " + stacked + " with a stack)");
  assert.ok(rests > 20, "too few states at rest: " + rests);
  assert.ok(bands.up > 0 && bands.down > 0, "the band never pointed both ways: " + JSON.stringify(bands));
});

/* REVIEW-7 #1 (P19d): the priority band sits BEHIND the chain card, the wall and the links (z-index 0, drawn before them in the stage), so it
   never covers the attack's rules text or the HIT FOR number; a band above the cards (z-index > 0) is the defect. */
test("T12: the priority band is drawn behind the stage's cards", () => {
  const css = require("fs").readFileSync(path.join(__dirname, "..", "ui", "table.css"), "utf8");
  const rule = css.match(/^\.pband\{[^}]*\}/m);
  assert.ok(rule, "no .pband rule");
  assert.match(rule[0], /z-index:0[;}]/, ".pband must stay behind the cards: " + rule[0].slice(0, 120));
  const js = require("fs").readFileSync(path.join(__dirname, "..", "ui", "table.js"), "utf8");
  assert.ok(js.indexOf('data-b="pband"') < js.indexOf('data-b="attack"'), "the band must be drawn before the attack card");
});

/* J195 (user, 2026-12-22, a real Enigma mirror): "We need visuals for +1 counters on auras". Every counter the engine keeps on a permanent
   is on that permanent's card at the table, and two of a kind with different counters never share one card. */
test("J195: a permanent's counters are on its card, and never hidden in a stack", () => {
  const sd = {counters: {a: {pow: 2}, b: {pow: 2}, c: {pow: 1}, v: {verse: 3}, z: {pow: 0}}, board: ["a", "b", "c", "z"].map(u => ({uid: u, card: {name: "Spectral Shield"}})).concat([{uid: "v", card: {name: "Malefic Incantation"}}, {uid: "s", susp: 2, card: {name: "Edge of Their Seats"}}])};
  assert.deepStrictEqual(T.permsOf(sd, null).map(x => [x.card.name, x.n, x.ctrs.map(q => q.t).join()]),
    [["Spectral Shield", 2, "+2"], ["Spectral Shield", 1, "+1"], ["Spectral Shield", 1, ""], ["Malefic Incantation", 1, "Verse 3"], ["Edge of Their Seats", 1, "Suspense 2"]]);
  assert.deepStrictEqual(T.permsOf(sd, 6).map(x => x.ctrs.map(q => q.t).join()), ["+2", "+2", "+1", "", "Verse 3", "Suspense 2"], "standing apart, each still wears its own");
  const src = require("fs").readFileSync(require("path").join(__dirname, "../ui/arena.js"), "utf8"); assert.match(src, /ctrChips\(x\.ctrs, /, "the arena draws them");
});

/* J200 (user, v8.99): the real Marked card stands on the marked hero's side. CR 9.3.1: "Marked is a special condition that a hero may have":
   the card is a picture of the condition, never a permanent, so no board, target or count may see it. */
test("J200: a marked hero wears the pinned Marked card; it is no permanent and takes one place in the row", () => {
  const db = env.DawnCards.buildMaps(env.DAWN_POOL.map(env.DawnCards.mapDbCard)), card = env.DawnCards.resolveEntry(db, {name: "Marked", p: 0, code: null, q: 1});
  assert.ok(card.resolved && card.img, "the pool holds the card and its picture");
  assert.match(card.tx, /marked until an opponent hits you/i);
  const st0 = deal("arakni", "enigma", "2"), aura = i => ({uid: "sh" + i, kind: "aura", card: {uid: "sh" + i, name: "Spectral Shield", ty: ["Token", "Aura"]}});
  const st = {...st0, sides: st0.sides.map((sd, i) => i ? {...sd, marked: true, board: [aura(1), aura(2), aura(3)]} : sd)};
  const at = (s, fit) => T.model(env.DawnView.view(s, 0), {seat: 0, holder: 0, legal: a => J.legal(s, a, 0), ui: {}, game: {slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef},
    paySum: J.paySum, art: [null, null], name: i => i ? "Foe" : "You", hitOf: () => null, wallOf: () => 0, markCard: card, fit});
  const m = at(st, 4);
  assert.strictEqual(m.opp.mark, card); assert.strictEqual(m.you.mark, null, "the unmarked hero wears none");
  assert.strictEqual(m.opp.perms.length, 3, "three Shields and the mark fit four places");
  assert.strictEqual(at(st, 2).opp.perms.length, 1, "two places: the mark takes one, so the Shields stack"); assert.strictEqual(at(st, 2).opp.perms[0].n, 3);
  assert.ok(!m.opp.perms.some(x => x.card.name === "Marked"), "never a permanent");
  assert.strictEqual(at(st0, 3).opp.mark, null);
});

/* J233 (user, 2026-12-25, a real Blaze game): "We need a representation of how many energy counters blaze has on her". The hero's counters lie
   under `counters.hero`, not under a uid, so no screen drew them: the table's marks, the hero's rail tile, the board page and the banish sheet do */
test("J233: the hero's counters are said on both sides of the table, on the rail and on the board page", () => {
  const st0 = deal("blaze", "blaze", "2"), st = {...st0, sides: st0.sides.map((sd, i) => ({...sd, counters: {...sd.counters, hero: {energy: i ? 5 : 3}, [sd.gear[0].uid]: {steam: 1}}}))};
  const at = s => T.model(env.DawnView.view(s, 0), {seat: 0, holder: 0, legal: a => J.legal(s, a, 0), ui: {}, game: {slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef},
    paySum: J.paySum, art: [null, null], name: i => i ? "Foe" : "You", hitOf: () => null, wallOf: () => 0, heroPow: s.builds[0].HPOW});
  const m = at(st), said = x => x.map(q => q.t).join();
  assert.deepStrictEqual([said(m.you.ctrs), said(m.opp.ctrs)], ["Energy 3", "Energy 5"], "both heroes' energy is public");
  assert.deepStrictEqual([at(st0).you.ctrs, at(st0).opp.ctrs], [[], []], "none held, none drawn");
  const hero = m.xtra.find(x => x.from === "hero"); assert.ok(hero, "Blaze's ability is on the rail"); assert.strictEqual(said(hero.ctrs), "Energy 3");
  const M = require("../ui/mat.js"), mat = o => M.model(env.DawnView.view(st, 0), o, {viewer: 0, game: {slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef}, hero: {name: "Blaze, Firemind", uid: "x"}, name: "Blaze"}).hero.counters;
  assert.deepStrictEqual([mat(0), mat(1)], [[["Energy", 3]], [["Energy", 5]]], "and on each board page, whatever uid the picture has");
  const src = require("fs").readFileSync(require("path").join(__dirname, "../ui/table.js"), "utf8");
  assert.match(src, /ctrChips\(x\.ctrs, "rail-ctrs-"/, "the rail draws them"); assert.strictEqual((src.match(/eb="(you|opp)-hctrs"/g) || []).length, 2, "the marks of both sides draw them"); assert.match(require("fs").readFileSync(require("path").join(__dirname, "../ui/arena.js"), "utf8"), /class="hctr" role="img"/);
});

test("the card on the chain is the one that attacks, also after an instant has answered it (J315, the user, v9.44)", () => {
  const A = (s, t, o) => ({ s, a: { t, ...o } });
  let st = S.deal({ hero: "enigma", foe: "dash", seed: "103715006", board: { cuts: {}, gearIdx: [1, 2, 7, 0, 3] }, first: 1, askPitch: true }, env).state;
  for(const x of [A(1, "play", { uid: 58, from: "hand", target: "hero" }), A(1, "boost", { yes: true }), A(1, "pass"), A(0, "pass"), A(1, "pass")]) st = step(st, x.a, x.s);
  assert.strictEqual(modelOf(st).chain.card.name, "Zero to Sixty", "before the instant");
  for(const x of [A(0, "play", { uid: 1, from: "hand" }), A(0, "paySel", { uid: 4 })]) st = step(st, x.a, x.s);
  if(st.pending) st = step(st, { t: "payConfirm" }, 0);
  assert.strictEqual(st.featured.card.name, "Oasis Respite", "the last card that resolved is the instant");
  assert.strictEqual(st.pend.card.name, "Zero to Sixty");
  assert.strictEqual(modelOf(st).chain.card.name, "Zero to Sixty", "the table still shows the attack");
});
