/* test/lean.test.js — M13 S2b: THE AUTO-PASS UNDER THE LEAN PROTOCOL (HIDDEN-HANDS.md §8 item 1).

   The full-state referee resolves a held play at once when no seat can respond (`someoneCanRespond`);
   that question reads the FOE's hidden hand, which a lean seat does not hold. With `lean` on the state
   the window always opens and each seat answers for itself (`judge.canRespond(g, seat)`, its own side
   only) by sending its own pass. The two rules must land on the same board. */
const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../tools/selfplay.js");
const V = require("../engine/view.js");
const {J, SP} = S;

const strip = g => JSON.stringify(g.sides.map(sd => { const o = {...sd}; delete o.log; delete o.feed; return o; }));

/* the held plays a full-state self-play game auto-resolved: the state before, the action, the seat */
function autoResolved(k0, k1, seed, want){
  let g = S.match(k0, k1, seed, 0); const out = [];
  for(let k = 0; k < 3000 && !g.over && out.length < want; k++){
    let moved = false;
    for(const s of [0, 1]){
      const a = SP.act(g, s, {search: false}); if(!a) continue;
      const r = J.reduce(g, a, s); if(r.error) continue;
      if(a.t === "play" && !(r.state.stack || []).length && !J.canRespond(r.state, 0) && !J.canRespond(r.state, 1)
         && !g.pending && !(g.stack || []).length && !r.state.pending && !r.state.promptQ?.length && !r.state.prompt)
        out.push({g, a, s, after: r.state});
      g = r.state; moved = true; break;
    }
    if(!moved) break;
  }
  return out;
}

const CASES = [["boltyn", "kayo", "lean-a"], ["azalea", "dorinthea", "lean-b"], ["iyslander", "fai", "lean-c"]]
  .flatMap(([a, b, sd]) => autoResolved(a, b, sd, 6));

test("the drill has held plays to judge", () => {
  assert.ok(CASES.length >= 6, "only " + CASES.length + " auto-resolved plays found");
});

test("lean: the window OPENS where the referee auto-resolved, and both seats' own passes land on the referee's board", () => {
  let opened = 0;
  for(const {g, a, s, after} of CASES){
    const r = J.reduce({...g, lean: true}, a, s);
    assert.equal(r.error, null, r.error);
    if(!(r.state.stack || []).length) continue;     /* not a held play (an attack goes to the chain) */
    opened++;
    let n = r.state;
    for(let k = 0; k < 4 && (n.stack || []).length; k++){
      const p = n.priority; assert.equal(J.canRespond(n, p), false, "a seat with nothing to do is asked to pass");
      const x = J.reduce(n, {t: "pass"}, p); assert.equal(x.error, null, x.error); n = x.state;
    }
    assert.equal((n.stack || []).length, 0, "two passes resolve the held play");
    assert.equal(strip(n), strip(after), "the lean rule's board differs from the referee's after " + a.t);
  }
  assert.ok(opened >= 3, "only " + opened + " windows opened");
});

test("the full-state referee keeps the auto-resolve (no lean flag)", () => {
  for(const {g, a, s, after} of CASES) assert.equal(strip(J.reduce(g, a, s).state), strip(after));
});

test("canRespond(g, seat) asks only that seat's side: the foe's hand masked to placeholders never changes the answer", () => {
  for(const {g} of CASES) for(const s of [0, 1]){
    const v = V.view(g, s), sides = v.sides.slice(); sides[s] = g.sides[s];
    assert.equal(J.canRespond({...v, sides, rng: g.rng}, s), J.canRespond(g, s));
  }
});

/* M13 S2 (the draw, RULING user 2026-12-08): both dead-position trackers are computed from PUBLIC facts, so the
   referee and each lean seat (its own side whole, the foe's hidden cards as placeholders) read the same signature. */
const leanOf = (g, s) => { const v = V.view(g, s), sides = v.sides.slice(); sides[s] = g.sides[s]; return {...v, sides}; };
test("lean: stillSig and loopSig read the same on the referee's state and on both seats' lean states", () => {
  let seen = 0, hidden = 0;
  for(const [k0, k1, sd] of [["boltyn", "kayo", "lean-d"], ["azalea", "dorinthea", "lean-e"], ["viserai", "bravo", "lean-f"]]){
    let g = S.match(k0, k1, sd, 0);
    for(let k = 0; k < 1500 && !g.over; k++){
      if(k % 7 === 0){
        const st = J.stillSig(g), lp = J.loopSig(g);
        for(const s of [0, 1]){ const l = leanOf(g, s);
          assert.equal(J.stillSig(l), st, "stillSig differs for seat " + s + " at step " + k);
          assert.equal(J.loopSig(l), lp, "loopSig differs for seat " + s + " at step " + k); }
        seen++; if(g.sides.some(x => (x.hand || []).length)) hidden++;
      }
      let moved = false;
      for(const s of [0, 1]){ const a = SP.act(g, s, {search: false}); if(!a) continue;
        const r = J.reduce(g, a, s); if(r.error) continue; g = r.state; moved = true; break; }
      if(!moved) break;
    }
  }
  assert.ok(seen >= 60 && hidden >= 30, "too few states judged: " + seen + "/" + hidden);
});

test("a hand that swaps cards without changing size reads unchanged; a size change does not", () => {
  const g = S.match("boltyn", "kayo", "lean-g", 0), sd = g.sides[1];
  assert.ok(sd.hand.length >= 1 && sd.deck.length >= 1);
  const swapped = {...g, sides: [g.sides[0], {...sd, hand: [sd.deck[0], ...sd.hand.slice(1)], deck: [sd.hand[0], ...sd.deck.slice(1)]}]};
  assert.equal(J.stillSig(swapped), J.stillSig(g)); assert.equal(J.loopSig(swapped), J.loopSig(g));
  const drawn = {...g, sides: [g.sides[0], {...sd, hand: sd.hand.concat(sd.deck[0]), deck: sd.deck.slice(1)}]};
  assert.notEqual(J.stillSig(drawn), J.stillSig(g)); assert.notEqual(J.loopSig(drawn), J.loopSig(g));
});

/* M13 S2c: A PAY OR SOAK SHEET'S REACH IS THE OWNER'S (HIDDEN-HANDS.md §8 item 4). The reach sums the hand's
   pitch, so a lean seat holding the foe's hand as placeholders cannot compute it: on a lean state the sheet
   carries none and opens with every option (the owner answers); the view withholds it from the other seat. */
const PM = require("../engine/prompts.js");
const FX = require("../engine/effects.js");
const soakSpec = {tag: "soak", side: 1, amount: 3, options: [{kind: "ward", cost: 99, amount: 3, uid: -1}, {kind: "ward", cost: 0, amount: 1, uid: -2}]};

test("lean: a soak sheet carries no reach and keeps an option the hand cannot reach; the full state filters it", () => {
  const g = S.match("boltyn", "kayo", "lean-s2c", 0);
  const full = PM.buildPrompt(g, soakSpec), lean = PM.buildPrompt({...g, lean: true}, soakSpec);
  assert.equal(typeof full.avail, "number");
  assert.equal(full.options.length, 1, "the full state drops the 99-cost option");
  assert.equal(lean.avail, null);
  assert.equal(lean.options.length, 2, "the lean sheet keeps every option for its owner to judge");
  /* the lean sheet's answer is the same on both seats' states: the foe's hand masked never changes it */
  for(const v of [0, 1]) assert.deepEqual(PM.buildPrompt({...V.view(g, v), lean: true}, soakSpec), lean);
  /* the owner's policy still knows its reach: the 99 is skipped, the free one is taken */
  const picked = sh => FX.soakPolicy(sh, g.sides[1]).map(i => sh.options[i].uid);
  assert.deepEqual(picked(lean), picked(full));
  assert.deepEqual(picked(lean), [-2]);
  /* a select on the lean sheet is not refused for want of a number the observer cannot know */
  assert.deepEqual(PM.promptToggleSel(lean, 0).sel, [0]);
  assert.deepEqual(PM.promptToggleSel(full, 0).sel, [0], "index 0 of the filtered sheet is the free option");
});

test("the view withholds a sheet's reach from the seat it is not addressed to (it is the foe's hand pitch)", () => {
  const g = S.match("boltyn", "kayo", "lean-s2c", 0);
  const p = PM.buildPrompt(g, soakSpec), gp = {...g, prompt: p};
  assert.equal(V.view(gp, 1).prompt.avail, p.avail, "the owner keeps it");
  assert.equal(V.view(gp, 0).prompt.avail, null, "the other seat does not");
});

test("lean: a soak confirm the owner cannot pay is refused (the clamp would forgive it); an observer's placeholder hand is trusted", () => {
  const g0 = S.match("boltyn", "kayo", "lean-s2c", 0), g = {...g0, lean: true};
  const p = PM.promptToggleSel(PM.buildPrompt(g, soakSpec), 0);
  assert.match(J.legal({...g, prompt: p}, {t: "promptConfirm"}, 1) || "", /cannot reach 99/);
  assert.equal(J.legal({...g, prompt: PM.promptToggleSel(PM.buildPrompt(g, soakSpec), 1)}, {t: "promptConfirm"}, 1), null);
  assert.equal(J.legal({...V.view(g, 0), lean: true, prompt: p}, {t: "promptConfirm"}, 1), null);
});
