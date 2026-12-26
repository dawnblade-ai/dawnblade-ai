/* ALPHA M6, THE J19 ROW (docs/ALPHA.md §8): "a legal move with no visible control". `promptctl` holds every prompt answer to a
   control on the sheet; this holds every ACTION `judge.moves` lists to a control on the table (ui/model.js): a ready hand card,
   rail tile, wall card or arena permanent that, selected (and, where the card has two routes, set on the route chooser), puts
   that action on the primary — or the primary itself. Driven through real games, every hero, seat 0, wherever it holds priority.

   What this found the day it was written (v7.39): a weapon that prints no attack drawn as a phantom swing (J32); a card whose play
   and hand ability are both legal (Agile Windup, Reaper's Call, Herald of Victoria) offering only the play; a group of identical
   tokens tapped through its FIRST copy, which the judge would not let act (a Spectral Shield made this turn) while another could.

   The declaration window of the defend step is held for its DEFENDS only: there the hand and the gear declare, and an instant
   waits for the reaction step's window (the same seat, the next step, CR 7.4) — a ruling of the screen, not a lost move. */
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const W = require("./helpers/extract").loadData();
const ROOT = path.join(__dirname, "..");
const env = { ...W, DAWN_POOL: require("../data/pool.js") };
Object.entries({ DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnView: "view", DawnPriority: "priority", DawnEffects: "effects" })
  .forEach(([k, f]) => { env[k] = require(path.join(ROOT, "engine", f + ".js")); });
const S = require("../ui/session.js"), MD = require("../ui/model.js");
const J = env.DawnJudge;

const ctxOf = st => ({ seat: 0, holder: J.waitingOn(st), legal: a => J.legal(st, a, 0),
  defending: env.DawnPriority.canDeclareDefenders(st, 0), game: { slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef },
  paySum: J.paySum, art: [null, null], name: i => i === 0 ? "You" : "Foe",
  link: vw => vw.pend && vw.pend.total != null ? J.linkNow(vw) : null, hitOf: () => null, wallOf: sd => env.DawnSparring.wallNow(sd),
  defOf: uid => J.defValueNow(st, 0, uid), live: (u, f) => J.handNow(st, 0, u, f), moves: () => J.moves(st, 0),
  board: uid => J.boardAttackOf(st, 0, uid) ? { attack: true, ability: !!J.boardAbilityOf(st, 0, "bp" + uid) } : J.boardAbilityOf(st, 0, uid) ? { attack: false } : null,
  heroPow: (() => { const hp = J.bOf(st, 0).HPOW; return hp ? { ...hp, uid: "hpow" } : null; })() });

/* every action a control of this model can put in motion */
function reachable(st, model){
  const mk = ui => model(env.DawnView.view(st, 0), { ...ctxOf(st), ui: ui || {} }), m = mk(), acts = [];
  const prim = m2 => { if(m2.primary && m2.primary.play) acts.push(m2.primary.play.a); if(m2.primary && m2.primary.act) acts.push(m2.primary.act); };
  prim(m);
  /* a declared blocker's tap takes it back (the same `defend` action): its tile is "blk", or it has left the fan for the wall (J13) */
  for(const c of m.wall || []) if(m.mineWall && m.mineWall[c.uid]) acts.push({ t: "defend", uid: c.uid });
  for(const x of (m.xtra || []).concat(m.hand)) if(x.state === "blk") acts.push({ t: "defend", uid: x.card.uid });
  for(const x of m.hand){ if(x.state !== "ready") continue;
    if(m.defending) { acts.push({ t: "defend", uid: x.card.uid }); continue; }
    const m1 = mk({ sel: { uid: x.card.uid, from: "hand" } }); prim(m1);
    if(m1.routes) for(const r of m1.routes) prim(mk({ sel: { uid: x.card.uid, from: "hand" }, route: { uid: x.card.uid, spec: r.spec } })); }
  for(const x of m.xtra || []){ if(x.state !== "ready") continue; acts.push(x.a); prim(mk({ sel: { uid: x.card.uid, from: x.from } })); }
  for(const c of m.wall || []) if(m.wallAct && m.wallAct[c.uid]) prim(mk({ sel: { uid: c.uid, from: "hand" } }));
  const board = st.sides[0].board || [];
  for(const x of (m.you && m.you.perms) || []) if(x.ready){
    /* J47: an arena card with an attack AND a second ability (Cutty Shark) is set on the route chooser, as a hand card is */
    const sel = { uid: x.uid, from: "board" }, m2 = mk({ sel });
    const ms2 = [m2].concat(((m2.routes) || []).map(r => mk({ sel, route: { uid: x.uid, spec: r.spec } })));
    for(const m3 of ms2) if(m3.primary && m3.primary.play){ const a = m3.primary.play.a; acts.push(a);
      /* a group is one card: any copy of it the judge lets act is the same move by another uid */
      const bp = /^bp/.test(String(a.uid));
      board.filter(b => b && (b.card || b).name === x.card.name).forEach(b => acts.push({ ...a, uid: bp ? "bp" + b.uid : b.uid })); } }
  return acts;
}
const same = (x, a) => x.t === a.t && String(x.uid) === String(a.uid) && (a.t !== "play" || (x.from || "hand") === (a.from || "hand"))
  && (a.t !== "activate" || (x.from || "") === (a.from || ""));

function drive(model){
  const miss = [], seen = { states: 0, moves: 0, decl: 0, kinds: {} };
  W.HEROES.forEach((h, k) => {
    let st = S.deal({ hero: h.k, foe: W.HEROES[(k + 5) % W.HEROES.length].k, seed: "j19", first: 0 }, env).state;
    for(let i = 0; i < 500 && !st.over; i++){
      if(J.waitingOn(st) === 0 && !st.pending && !st.prompt){
        const decl = st.step === "defend" && env.DawnPriority.canDeclareDefenders(st, 0);
        const ms = J.moves(st, 0).filter(a => !decl || a.t === "defend");
        if(ms.length){ seen.states++; if(decl) seen.decl++;
          const acts = reachable(st, model);
          for(const a of ms){ seen.moves++; if(/^bp/.test(String(a.uid))) seen.bp = (seen.bp || 0) + 1; seen.kinds[a.t + "/" + (a.from || "")] = (seen.kinds[a.t + "/" + (a.from || "")] || 0) + 1;
            if(!acts.some(x => same(x, a))) miss.push(h.k + " " + st.phase + "/" + st.step + " " + JSON.stringify(a)); } }
      }
      const w = J.waitingOn(st), a = env.DawnSparring.act(st, w, {}); if(!a) break;
      const r = J.reduce(st, a, w); if(r.error) break; st = r.state;
    }
  });
  return { miss, seen };
}

module.exports = { reachable, drive, ctxOf };
if(process.env.NOTEST) return;
test("M6 J19: every move the judge lists for a seat with priority is reachable by a control on the table", () => {
  const { miss, seen } = drive(MD.model);
  assert.deepStrictEqual(miss.slice(0, 8), [], miss.length + " legal moves had no control");
  assert.ok(seen.states > 800 && seen.moves > 1500, "too little was driven: " + JSON.stringify(seen));
  assert.ok(seen.decl > 50, "the declaration window was reached only " + seen.decl + " times");
  for(const k of ["play/hand", "activate/hand", "activate/", "activate/hero", "defend/", "play/arsenal"])
    assert.ok(seen.kinds[k] > 3, "no '" + k + "' move was ever listed: " + JSON.stringify(seen.kinds));
});

test("sabotage: a table that drops the route chooser, a rail tile kind or the arena is caught", () => {
  const noRoutes = (v, ctx) => { const m = MD.model(v, { ...ctx, ui: { ...ctx.ui, route: null } }); return { ...m, routes: null }; };
  const noGear = (v, ctx) => { const m = MD.model(v, ctx); return { ...m, xtra: (m.xtra || []).filter(x => x.from !== "gear" && x.from !== "ability") }; };
  const noArena = (v, ctx) => { const m = MD.model(v, ctx); return { ...m, you: { ...m.you, perms: [] } }; };
  for(const [name, f] of [["routes", noRoutes], ["gear", noGear], ["arena", noArena]])
    assert.ok(drive(f).miss.length > 0, "dropping the " + name + " went unnoticed");
});

/* v9.33: "Let the coach choose" is the tutorial's alone, so in every other game the plain sheet must hold every answer itself: never empty, and always with
   the one the computer would give (the cost questions that are no prompt: fuse, boost, charge, X, a target, a discard ...) */
test("without a Coach nobody is stuck: every plain question's sheet holds the computer's own answer", () => {
  const R = require("../tools/reports.js"), env = R.pageEnv(); env.DawnUISession = require("../ui/session.js");
  const SH = require("../ui/panels.js"), VW = require("../engine/view.js"), JD = env.DawnJudge, AI = env.DawnSparring, H = env.HEROES.map(h => h.k), asked = {}, after = (g, a) => { const o = JD.reduce(g, a, 0); return o.error ? null : JSON.stringify(o.state.sides); };
  H.forEach((hero, k) => { let g = env.DawnUISession.deal({hero, foe: H[(k * 5 + 3) % H.length], seed: "q" + k, first: k % 2, askPitch: true, board: null}, env).state;
    for(let n = 0; n < 1500 && !g.over; n++){ const s = JD.waitingOn(g), a = AI.act(g, s), p = s === 0 && JD.pendingOf(g);
      if(p && p.kind !== "pay"){ const sh = SH.sheetOf(VW.view(g, 0), {seat: 0, legal: x => JD.legal(g, x, 0), coach: false}), want = after(g, a); asked[p.kind] = (asked[p.kind] || 0) + 1;
        assert.ok(want && sh && sh.items.some(i => after(g, i.act) === want), hero + ", " + p.kind + ": the sheet lacks " + JSON.stringify(a)); assert.ok(!sh.items.some(i => i.coach)); }
      const o = JD.reduce(g, a, s); assert.ok(!o.error, o.error); g = o.state; } });
  assert.ok(Object.keys(asked).length >= 6, JSON.stringify(asked));
});
