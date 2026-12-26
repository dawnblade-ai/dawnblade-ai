/* WHO GAVE EACH BONUS (A5, ui/tally.js `ledger`, v9.37; docs/AFTER-THE-GAME.md §3). An attack is counted with every bonus it had; beside it stands who
   gave each point. Held two ways:
     1. over a game of every hero, twice: the base power, the card's own text and every gift add up to the power that hit the wall, for every attack.
        What does not is `unnamed`, and it must be 0 (6,366 attacks were read that way when this was built, and one missing name was found and named).
     2. small games dealt by hand, where the right answer is known beforehand from the printed cards.
   Then each thing the engine says about a bonus is left out in turn: the books must notice. */
const test = require("node:test"), assert = require("node:assert/strict");
const R = require("../tools/reports.js"); globalThis.self = globalThis;
const S = require("../ui/session.js"), AG = require("../ui/again.js"), T = require("../ui/tally.js");
const env = Object.assign(R.pageEnv(), {DawnUISession: S, DawnUIAgain: AG});
const J = env.DawnJudge, SP = env.DawnSparring, C = env.DawnCards, EAR = env.DawnEffects.EAR, H = env.HEROES.map(h => h.k);

function game(hero, foe, seed, first){
  const rec = {hero, foe, seed, first, askPitch: false, board: null, actions: []}; let g = AG.dealt(rec, env);
  while(!g.over && rec.actions.length < 4000){ const s = J.waitingOn(g), a = SP.act(g, s), o = J.reduce(g, a, s); assert.ok(!o.error, o.error); rec.actions.push({s, a}); g = o.state; }
  return rec;
}
const GAMES = H.flatMap((h, i) => [[h, H[(i + 4) % H.length], "gift-a" + i, i % 2], [h, H[(i + 9) % H.length], "gift-b" + i, (i + 1) % 2]]).map(x => game(...x)).concat([game("azalea", "enigma", "p1325", 1)]);   /* the last: Drill Shot's own piercing */
const COUNTS = GAMES.map(r => T.count(r, env)), rowsOf = (c, s) => Object.values(c.seats[s].rows), sum = (xs, k) => xs.reduce((a, r) => a + r[k], 0);

test("every point of power has an owner: every attack of a game of every hero", () => {
  const n = COUNTS.reduce((a, c) => a + c.seats[0].attacks + c.seats[1].attacks, 0); assert.ok(n > 700, n + " attacks");
  assert.deepEqual(COUNTS.map((c, i) => [GAMES[i].hero + "/" + GAMES[i].foe, c.unnamed]).filter(x => x[1][0] || x[1][1]), []);
  const all = k => COUNTS.reduce((a, c) => a + c.seats[0][k] + c.seats[1][k], 0); assert.ok(all("gave") > 400 && all("took") > 5, "gave " + all("gave") + ", took " + all("took"));
});
test("a gift is told three ways, and they agree: the giver's row, the seat, and the hits it was in", () => {
  COUNTS.forEach(c => { const g = [0, 0], t = [0, 0], hits = c.turns.flatMap(x => x.hits);
    hits.forEach(h => (h.gifts || []).forEach(x => { assert.ok(x.n && x.name && x.name !== h.name, JSON.stringify(x)); if(x.n > 0) g[x.by] += x.n; else t[x.by] -= x.n; }));
    [0, 1].forEach(s => { assert.equal(sum(rowsOf(c, s), "gave"), c.seats[s].gave); assert.equal(sum(rowsOf(c, s), "took"), c.seats[s].took); assert.equal(c.seats[s].gave, sum(rowsOf(c, s), "got"), "given is got");
      for(const r of rowsOf(c, s)){ for(const k of ["gave", "took", "got"]) assert.ok(Number.isInteger(r[k]) && r[k] >= 0, r.name); assert.ok(!/ — |, (?:Might|Vigor|Agility|Booze)|^(?:Might|Vigor|Agility), /.test(r.name), "one card, one name: " + r.name); } });
    /* a popped attack's hit is the attack's too; none was made without a gift line being kept with it */
    assert.deepEqual([g, t], [[c.seats[0].gave, c.seats[1].gave], [c.seats[0].took, c.seats[1].took]]); });
});

/* ---- dealt by hand ---- */
let N = 9000;
const {card: dbCard} = require("./helpers/judged.js"), card = (name, p) => { const c = dbCard(name, p); assert.ok(c && c.name === name, name); return {...c, uid: ++N}; };
/* seat 0 is `hero` with exactly these cards and all the resources it wants; seat 1 has an empty hand and no deck to block with. `plan`: names, in order;
   everything nobody planned is a pass or the computer's own answer */
function hand(hero, cards, plan, o){
  o = o || {}; let g = AG.dealt({hero, foe: o.foe || "dorinthea", seed: "gift", first: 0, askPitch: false, board: null, actions: []}, env);
  const sides = g.sides.map((s, i) => i ? {...s, hand: (o.theirs || []).slice()} : {...s, hand: cards.slice(), res: 20, ap: 5}); g = {...g, sides}; if(o.set) g = o.set(g) || g;
  const start = g, actions = [], todo = plan.slice(), log = [];
  for(let k = 0; k < 400 && !g.over && !(o.until ? o.until(g, todo) : !todo.length && !g.pend && !(g.stack || []).length && !g.prompt && !g.pending); k++){
    const s = J.waitingOn(g), ms = J.moves(g, s); let a = null;
    const isIt = m => { if(m.uid == null || m.t !== "play" && m.t !== "activate") return false; const sd = g.sides[s], c = [].concat(sd.hand, sd.arsenal || [], sd.gear, sd.board.map(b => ({...b.card, uid: b.uid}))).filter(x => x && x.uid === m.uid)[0]; return c && c.name === todo[0]; };
    if(g.pending || g.prompt) a = SP.act(g, s);
    else if(todo.length && (a = ms.filter(isIt)[0])) todo.shift();
    else { a = ms.filter(m => m.t === "pass")[0] || SP.act(g, s); if(!todo.length && ["pass", "defend", "advance", "strike"].indexOf(a.t) < 0) break; }   /* the plan is done and the last link has settled */
    const r = J.reduce(g, a, s); assert.ok(!r.error, r.error); actions.push({s, a}); log.push(a.t); g = r.state;
  }
  assert.deepEqual(todo, [], "not played; " + log.join(" "));
  return T.count({actions}, env, start);
}
const facts = (c, s, name) => { const r = c.seats[s].rows[name]; return r ? [r.gave, r.took, r.got] : null; };
const arena = (g, i, names) => { g.sides[i] = {...g.sides[i], board: names.map(n => { const c = card(n); return {card: c, kind: "token", spent: false, uid: c.uid, sd: null, ...(i === 0 ? {madeBy: 1} : {})}; })}; return g; };

test("the next attack's bonus is its giver's: Nimblism's 3, on the attack that had 4 of its own", () => {
  const c = hand("bravo", [card("Nimblism", 1), card("Wounding Blow", 1)], ["Nimblism", "Wounding Blow"]);
  assert.deepEqual(facts(c, 0, "Nimblism"), [3, 0, 0]); assert.deepEqual(facts(c, 0, "Wounding Blow"), [0, 0, 3]); assert.equal(c.seats[0].rows["Wounding Blow"].sent, 7); assert.equal(c.seats[0].rows["Nimblism"].sent, 0); assert.deepEqual(c.unnamed, [0, 0]);
  assert.deepEqual(c.turns[0].hits.map(h => h.gifts), [[{name: "Nimblism", by: 0, n: 3}]]);
});
test("a bonus that waits for another kind of attack is not said of this one", () => {
  const c = hand("dorinthea", [card("Sharpen Steel", 1), card("Wounding Blow", 1)], ["Sharpen Steel", "Wounding Blow", "Dawnblade"], {foe: "bravo"});
  assert.deepEqual(facts(c, 0, "Wounding Blow"), [0, 0, 0]); assert.equal(c.seats[0].rows["Wounding Blow"].sent, 4);
  assert.deepEqual(facts(c, 0, "Sharpen Steel"), [3, 0, 0], "it waited for the weapon"); assert.deepEqual(facts(c, 0, "Dawnblade"), [0, 0, 3]); assert.equal(c.seats[0].gave, 3);
});
test("two givers in one attack are two lines, and a bonus played onto the chain is its own card's", () => {
  const c = hand("bravo", [card("Nimblism", 1), card("Wounding Blow", 1), card("Lightning Press", 1)], ["Nimblism", "Wounding Blow", "Lightning Press"]);
  assert.deepEqual(facts(c, 0, "Nimblism"), [3, 0, 0]); assert.deepEqual(facts(c, 0, "Lightning Press"), [3, 0, 0]); assert.deepEqual(facts(c, 0, "Wounding Blow"), [0, 0, 6]);
  assert.deepEqual(c.turns[0].hits[0].gifts.map(x => [x.name, x.n]).sort(), [["Lightning Press", 3], ["Nimblism", 3]]);
});
test("counters are their giver's at every swing, not only the first", () => {
  const c = hand("dorinthea", [card("Glisten", 1)], ["Glisten", "Dawnblade"], {foe: "bravo"}), r = c.seats[0].rows.Dawnblade;
  assert.equal(r.attacks, 1); assert.deepEqual(facts(c, 0, "Glisten"), [4, 0, 0]); assert.deepEqual([r.got, r.sent], [4, r.sent]); assert.equal(r.sent, 4 + card("Dawnblade").power);
});
test("what the other side takes off an attack is theirs: Frailty on a swing, Drag Down on the wall", () => {
  let c = hand("dorinthea", [], ["Dawnblade"], {foe: "bravo", set: g => arena(g, 0, ["Frailty"])});
  assert.deepEqual(facts(c, 1, "Frailty"), [0, 1, 0]); assert.equal(c.seats[0].rows.Dawnblade.sent, card("Dawnblade").power - 1); assert.equal(c.seats[0].rows.Frailty, undefined, "not a card of the hero it weakens");
  c = hand("bravo", [card("Wounding Blow", 1)], ["Wounding Blow", "Drag Down"], {theirs: [card("Drag Down", 1)]});
  assert.deepEqual(facts(c, 1, "Drag Down"), [0, 3, 0]); assert.equal(c.seats[0].rows["Wounding Blow"].sent, 1); assert.deepEqual(c.unnamed, [0, 0]); assert.deepEqual(c.turns[0].hits[0].gifts, [{name: "Drag Down", by: 1, n: -3}]);
});
test("power never goes below 0, and what was taken beyond that took nothing", () => {
  const c = hand("dorinthea", [], ["Dawnblade"], {foe: "bravo", set: g => arena(g, 0, ["Frailty", "Frailty", "Frailty", "Frailty", "Frailty"])}), p = card("Dawnblade").power;
  assert.equal(c.seats[0].rows.Dawnblade.sent, 0); assert.deepEqual(facts(c, 1, "Frailty"), [0, p, 0]); assert.deepEqual(c.unnamed, [0, 0]);
});
test("tokens that leave together each keep their own name", () => {
  const c = COUNTS.flatMap(x => x.seats).flatMap(s => Object.keys(s.rows)); assert.ok(c.includes("Might")); assert.ok(!c.some(n => /^Might, |, Might$/.test(n)));
});
test("left out, each thing said about a bonus is missed: the books do not add up without it", () => {
  const own = Object.getOwnPropertyDescriptor(EAR, "fn");
  for(const k of ["next", "grant", "mark", "ctr", "pump", "swing"]){
    let fn = null, last = null, cut = 0; const deaf = e => { if(e.k === k){ cut++; return; } fn(e); };
    Object.defineProperty(EAR, "fn", {configurable: true, get: () => fn && deaf, set: v => { if(v === deaf) fn = last; else { fn = v; if(v) last = v; } }});   /* handed back by `linkNow`, it is the same listener */
    let bad = 0; try { for(let i = 0; i < GAMES.length && !bad; i++){ const u = T.count(GAMES[i], env).unnamed; bad = u[0] + u[1]; } } finally { Object.defineProperty(EAR, "fn", own); }
    assert.ok(cut > 0, "no game of these said " + k); assert.ok(bad > 0, "nobody missed " + k);
  }
  assert.equal(EAR.fn, null); assert.equal(EAR.op, null, "and no op is left standing");
});
test("a reading is not an event: asking what the link is worth says nothing to whoever counts", () => {
  let n = 0, asked = 0;
  for(const G of GAMES){ let g = AG.dealt(G, env); for(const x of G.actions){ g = J.reduce(g, x.a, x.s).state; if(!g.pend) continue; asked++; EAR.fn = () => { n++; }; try { J.linkNow(g); } finally { assert.equal(typeof EAR.fn, "function", "and the listener is handed back"); EAR.fn = null; } } }
  assert.ok(asked > 1000, asked + " readings"); assert.equal(n, 0);
});
