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

/* ---- S2c part 2: THE SEALED ANSWER (v7.63). A sheet that picks out of a hidden hand, and a pay that pitches from it,
   is answered by index on the owner's state; `judge.seal` names the picked and pitched uids, so the OTHER seat's lean
   state (the named cards revealed into their slots) lands where the referee lands. ---- */
function toSeal(k0, k1, want){
  let g = {...S.match(k0, k1, "seal", 0), lean: true};
  for(let k = 0; k < 1500 && !g.over; k++){
    let moved = false;
    for(const s of [0, 1]){
      const raw = SP.act(g, s, {search: false}); if(!raw) continue;
      const a = J.seal(g, raw, s);
      if(a[want] && (want !== "cards" || g.prompt.zone === "hand")) return {g, s, raw, a};
      const o = J.reduce(g, a, s); if(o.error) continue;
      g = o.state; moved = true; break;
    }
    if(!moved) break;
  }
  return null;
}
/* the observer: its lean state, the uids the action names revealed in their slots */
function observe(g, s, a){
  const v = 1 - s, hid = V.hiddenUids(g, v);
  let vg = {...leanOf(g, v), lean: true};
  for(const u of [].concat(a.cards || [], a.pitch || [])) if(hid.has(String(u))) vg = V.reveal(vg, hid.get(String(u)));
  return J.reduce(vg, a, s);
}
const pub = (g, s) => { const sd = g.sides[s]; return JSON.stringify({grave: (sd.grave || []).map(c => c.uid), pitch: (sd.pitch || []).map(c => c.uid),
  banish: (sd.banish || []).map(c => c.uid), arsenal: sd.arsenal ? (sd.arsenal._faceUp ? sd.arsenal.uid : "down") : null, hand: (sd.hand || []).length, res: sd.res}); };
for(const [k0, k1, want] of [["kayo", "bravo", "cards"], ["kayo", "iyslander", "pitch"]]){
  test(`sealed ${want}: ${k0} v ${k1} — the observer's lean state lands on the referee's public board; unsealed it does not`, () => {
    const f = toSeal(k0, k1, want);
    assert.ok(f, "no sealed " + want + " in the drive");
    const ref = J.reduce(f.g, f.a, f.s);
    assert.equal(ref.error, null);
    const obs = observe(f.g, f.s, f.a);
    assert.equal(obs.error, null);
    assert.equal(pub(obs.state, f.s), pub(ref.state, f.s));
    /* the sabotage: the same answer unsealed names nothing to reveal, and the observer moves (or pitches) a placeholder */
    const bare = observe(f.g, f.s, f.raw);
    assert.ok(bare.error || pub(bare.state, f.s) !== pub(ref.state, f.s), "the unsealed answer should not land");
  });
}
test("a sealed answer that names a card the sheet does not hold is refused on the full state; a lean placeholder slot is trusted", () => {
  const f = toSeal("kayo", "bravo", "cards");
  const bad = {...f.a, cards: [-999]};
  assert.match(J.legal(f.g, bad, f.s) || "", /sealed answer names a card/);
  assert.match(J.legal(f.g, {...f.a, cards: []}, f.s) || "", /names 0 cards for 1 picks/);
  assert.equal(J.legal(f.g, f.a, f.s), null);
  assert.equal(J.seal(f.g, {t: "pass"}, f.s).cards, undefined, "only a confirm is sealed");
  assert.equal(J.seal(f.g, f.raw, 1 - f.s), f.raw, "only the sheet's owner seals");
});

/* ---- S2c part 3: THE LEAN POOL — a placeholder passes every field filter while a lean state is judged ---- */
const ph = {uid: "?1h0", name: "(hidden)", hidden: true};
test("promptFilter: a placeholder passes the field tests only inside leanScope; the structural exclusions still refuse", () => {
  const f = PM.promptFilter({type: "attack", pitch: 3, tt: "Arrow"});
  assert.equal(f(ph), false, "outside a lean judgement a placeholder matches nothing (today's answer)");
  assert.equal(PM.leanScope(() => f(ph)), true, "inside, the pool is every hidden slot");
  assert.equal(PM.leanScope(() => PM.promptFilter({onlyUid: 7})(ph)), false, "a declared target is a uid, not a field");
  assert.equal(PM.leanScope(() => PM.promptFilter({notSelf: true})(ph)), false, "an unresolved exclusion still refuses");
  assert.equal(PM.leanScope(() => f({uid: 5, name: "x", ty: ["Action"], pitch: 1})), false, "a real card is still read");
});
/* the first activation of a hand-gated ability (Azalea's arrow gear) the referee accepts, with the observer's lean state */
function handGated(k0, k1, seed){
  let g = S.match(k0, k1, seed, 0);
  for(let k = 0; k < 3000 && !g.over; k++){
    let moved = false;
    for(const s of [0, 1]){
      const a = SP.act(g, s, {search: false}); if(!a) continue;
      const r = J.reduce(g, a, s); if(r.error) continue;
      if(a.t === "activate" && /arrow/i.test(J.legal(leanOf(g, 1 - s), a, s) || "")) return {g, a, s};
      g = r.state; moved = true; break;
    }
    if(!moved) break;
  }
  return null;
}
test("lean: the observer accepts a hand-gated activation (\"holds an arrow\") the referee accepted; the same view unflagged refuses it", () => {
  const f = handGated("azalea", "dorinthea", "lean-b") || handGated("dorinthea", "azalea", "lean-d");
  assert.ok(f, "no hand-gated activation in the drive");
  assert.equal(J.legal(f.g, f.a, f.s), null, "the referee accepts it");
  assert.equal(J.legal({...leanOf(f.g, 1 - f.s), lean: true}, f.a, f.s), null, "the lean observer trusts the hidden hand");
});

/* ---- M13 S2d: P13, AFFORDABILITY BEFORE THE PITCH (HIDDEN-HANDS.md §8 item 3) ----
   The observer's lean state holds the foe's hand as placeholders, which pitch nothing it can read, so
   `payCeiling` said "you cannot raise it" to every play the foe paid from hand. Inside the lean scope a
   placeholder counts `PITCH_CEIL`: the observer trusts the claim; the actor's own state still judges it. */
const PR = require("../engine/parser.js");
const {readPool} = require("./helpers/extract");

test("PITCH_CEIL is the most any pinned card pitches", () => {
  const pool = readPool(), cards = Array.isArray(pool) ? pool : Object.values(pool);
  const max = cards.reduce((m, c) => Math.max(m, +(c && c.pitch) || 0), 0);
  assert.ok(max > 0, "the pool read no pitch at all");
  assert.equal(PR.PITCH_CEIL, max);
});

function paidFromHand(k0, k1, seed, want){
  let g = S.match(k0, k1, seed, 0); const out = [];
  for(let k = 0; k < 3000 && !g.over && out.length < want; k++){
    let moved = false;
    for(const s of [0, 1]){
      const a = SP.act(g, s, {search: false}); if(!a) continue;
      const r = J.reduce(g, a, s); if(r.error) continue;
      if(a.t === "play" && a.from === "hand" && !g.pending && !g.prompt){
        const c = (g.sides[s].hand || []).find(x => x.uid === a.uid);
        if(c && (J.handNow(g, s, c.uid) || {}).cost > (g.sides[s].res || 0)) out.push({g, a, s});
      }
      g = r.state; moved = true; break;
    }
    if(!moved) break;
  }
  return out;
}
const P13 = [["boltyn", "kayo", "p13-a"], ["azalea", "dorinthea", "p13-b"], ["viserai", "prism", "p13-c"]]
  .flatMap(([a, b, sd]) => paidFromHand(a, b, sd, 6));

test("lean: a foe's play paid from its hidden hand is legal on the observer's lean state (P13 trusted)", () => {
  assert.ok(P13.length >= 6, "only " + P13.length + " hand-paid plays found");
  for(const {g, a, s} of P13){
    assert.equal(J.legal(g, a, s), null, "the referee allows it");
    const r = V.hiddenUids(g, 1 - s).get(String(a.uid));   /* the action names the card it plays: the observer learns it */
    const obs = {...V.reveal(leanOf(g, 1 - s), r), lean: true};
    assert.equal(J.legal(obs, a, s), null, a.uid + " refused on the observer's lean state");
    assert.equal(J.legal({...leanOf(g, s), lean: true}, a, s), null, "the actor's own lean state allows it");
  }
});

test("lean: the actor's own lean state still refuses a play its real hand cannot pay; outside a lean judgement a placeholder pitches 0", () => {
  const {g, a, s} = P13[0];
  const poor = JSON.parse(JSON.stringify(g)); const sd = poor.sides[s];
  sd.hand = sd.hand.filter(c => c.uid === a.uid); sd.res = 0;
  assert.match(String(J.legal({...poor, lean: true}, a, s)), /cannot raise it/);
  const ph = V.view(g, 1 - s).sides[s].hand.filter(c => c.hidden === true);
  assert.ok(ph.length, "the observer sees placeholders");
  assert.equal(PR.payCeiling({hand: ph}), 0, "a full-state reader never trusts a placeholder");
  assert.equal(PR.leanScope(() => PR.payCeiling({hand: ph})), PR.PITCH_CEIL * ph.length);
});

/* M13 S2f (P3): setting a card face down names its hand SLOT, never the card. */
function arsenalSteps(k0, k1, seed, want){
  let g = S.match(k0, k1, seed, 0); const out = [];
  for(let k = 0; k < 3000 && !g.over && out.length < want; k++){
    let moved = false;
    for(const s of [0, 1]){
      const a = SP.act(g, s, {search: false}); if(!a) continue;
      const r = J.reduce(g, a, s); if(r.error) continue;
      if(a.t === "arsenal" && a.uid != null && !a.heave) out.push({g, a, s, after: r.state});
      g = r.state; moved = true; break;
    }
    if(!moved) break;
  }
  return out;
}
test("lean: the arsenal step seals to a hand slot; the referee lands the same board; the observer's lean state moves the placeholder", () => {
  const xs = arsenalSteps("fai", "briar", "s2f", 3).concat(arsenalSteps("dash", "kayo", "s2f", 3));
  assert.ok(xs.length >= 2, "arsenal steps found: " + xs.length);
  for(const {g, a, s, after} of xs){
    const sl = J.seal(g, a, s);
    assert.equal(sl.uid, undefined, "the sealed step names no card");
    assert.equal(g.sides[s].hand[sl.slot].uid, a.uid, "the slot is the card's hand index");
    const r = J.reduce(g, sl, s);
    assert.ok(!r.error, r.error);
    assert.equal(strip(r.state), strip(after), "the slot and the uid land the same board");
    const v = 1 - s, lv = V.view(g, v);
    const x = J.reduce({...lv, sides: lv.sides.map((sd, i) => i === v ? g.sides[v] : sd), rng: g.rng}, sl, s);
    assert.ok(!x.error, x.error);
    assert.equal(x.state.sides[s].hand.length, after.sides[s].hand.length);
    if(lv.sides[s].hand[sl.slot].hidden) assert.equal(x.state.sides[s].arsenal.hidden, true, "a hidden card stays hidden in the arsenal");
  }
});
test("lean: a sealed arsenal step refuses a slot past the hand and a slot beside a card", () => {
  const [{g, a, s}] = arsenalSteps("fai", "briar", "s2f", 1);
  assert.match(J.legal(g, {t: "arsenal", slot: g.sides[s].hand.length}, s) || "", /no card in that hand slot/);
  assert.match(J.legal(g, {t: "arsenal", slot: -1}, s) || "", /no card in that hand slot/);
  assert.match(J.legal(g, {t: "arsenal", slot: 0, uid: a.uid}, s) || "", /not both/);
  assert.equal(J.seal(g, {t: "arsenal", uid: null}, s).slot, undefined, "an empty step is not sealed");
});

/* M13 S2g: THE RE-VIEW (HIDDEN-HANDS.md §8 item 9). A lean seat cannot forget: once a known card's mark goes stale
   the lean state still holds it face up. `view.reView` re-masks a lean state the way the referee's view would, and
   judge.reduce applies it after every lean step. */
const leanAt = (g, s) => { const v = V.view(g, s), sides = v.sides.slice(); sides[s] = g.sides[s]; return {...v, sides, rng: g.rng, lean: true}; };
function states(k0, k1, seed, want){
  let g = S.match(k0, k1, seed, 0); const out = [];
  for(let k = 0; k < 3000 && !g.over && out.length < want; k++){
    let moved = false;
    for(const s of [0, 1]){
      const a = SP.act(g, s, {search: false}); if(!a) continue;
      const r = J.reduce(g, a, s); if(r.error) continue;
      g = r.state; moved = true; if(k % 7 === 0) out.push(g); break;
    }
    if(!moved) break;
  }
  return out;
}
const RV = [["boltyn", "kayo", "s2g-a"], ["azalea", "dorinthea", "s2g-b"], ["arakni", "fai", "s2g-c"]].flatMap(([a, b, sd]) => states(a, b, sd, 12));
test("reView: a current lean state is left as it is (placeholders, unseen and the joint rng kept)", () => {
  assert.ok(RV.length >= 24, "states: " + RV.length);
  for(const g of RV) for(const v of [0, 1]){
    const L = leanAt(g, v);
    assert.deepEqual(V.reView(L, v), L);
  }
});
test("reView: a foe hand card whose mark went stale is masked again, and its card joins unseen", () => {
  let n = 0;
  for(const g of RV) for(const v of [0, 1]){
    const f = 1 - v, hand = g.sides[f].hand || [], vh = V.view(g, v).sides[f].hand, i = hand.findIndex((c, j) => c && vh[j].hidden);
    if(i < 0) continue;
    /* the seat saw it (a reveal marked it): its lean state holds it face up */
    const sides = g.sides.slice(); sides[f] = {...sides[f], hand: hand.map((c, j) => j === i ? {...c, _kh: true} : c)};
    const L = leanAt({...g, sides}, v);
    assert.equal(L.sides[f].hand[i].uid, hand[i].uid);
    /* the mark goes stale (clearKnown drops it); the lean state still holds the card, until re-viewed */
    const stale = {...L, sides: L.sides.map((sd, o) => o !== f ? sd : {...sd, hand: sd.hand.map((c, j) => { if(j !== i) return c; const x = {...c}; delete x._kh; return x; })})};
    const R = V.reView(stale, v);
    assert.deepEqual(R, leanAt(g, v), "the re-view equals the referee's lean view");
    assert.equal(R.sides[f].hand[i].hidden, true);
    assert.ok(R.sides[f].unseen.some(c => c.uid === hand[i].uid), "the card is in unseen");
    n++;
  }
  assert.ok(n >= 12, "cases: " + n);
});
test("reView: a full state is simply viewed; judge.reduce re-views a lean state and leaves the referee's alone", () => {
  const g = RV[3];
  assert.deepEqual(V.reView(g, 1), V.view(g, 1));
  let hits = 0;
  for(const g of RV) for(const v of [0, 1]){
    const s = g.priority != null ? g.priority : g.turnSeat; if(s == null) continue;
    const a = SP.act(g, s, {search: false}); if(!a) continue;
    const full = J.reduce({...g, lean: true}, J.seal(g, a, s), s); if(full.error) continue;
    assert.equal(full.state.viewSeat, undefined, "the referee's state is never masked");
    const x = J.reduce(leanAt(g, v), J.seal(g, a, s), s); if(x.error) continue;
    assert.deepEqual(V.reView(x.state, v), x.state, "a lean reduce returns a state already re-viewed");
    hits++;
  }
  assert.ok(hits >= 12, "lean steps: " + hits);
});

/* M13 S2e, P5: THE REVEAL MESSAGE. A step that turns a foe's hidden deck card public (a clash, a boost's banish,
   a deck-top banish) carries it as `rv`; the observer's lean state steps through the real card and lands where
   the referee's view lands. A draw (seen by its owner only) is never in `rv`; the referee refuses a lying `rv`. */
function deckReveals(k0, k1, seed, want){
  let g = {...S.match(k0, k1, seed, 0), lean: true}; const out = [];
  for(let k = 0; k < 3000 && !g.over && out.length < want; k++){
    let moved = false;
    for(const s of [0, 1]){
      const a = J.seal(g, SP.act(g, s, {search: false}), s); if(!a) continue;
      const r = J.reduce(g, a, s); if(r.error) continue;
      const ra = J.reveals(g, a, s);
      if((ra.rv || []).some(e => e.zone === "deck")) out.push({g, a: ra, s, after: r.state});
      g = r.state; moved = true; break;
    }
    if(!moved) break;
  }
  return out;
}
let DR_ = null; const drs = () => DR_ || (DR_ = [["kayo", "iyslander", "s2e-a"], ["dash", "kayo", "s2e-b"], ["kayo", "bravo", "s2e-c"]].flatMap(([a, b, sd]) => deckReveals(a, b, sd, 4)));
test("reveal: a deck card the step turns public rides the action; the observer steps through it and lands on the referee's view", () => {
  const DR = drs(); assert.ok(DR.length >= 3, "deck reveals found: " + DR.length);
  let fixed = 0;
  for(const {g, a, s, after} of DR){
    assert.ok(!J.legal(g, a, s), "the referee accepts the true reveal");
    for(const v of [0, 1]){
      const mine = a.rv.filter(e => e.owner !== v && e.zone === "deck"); if(!mine.length) continue;
      const want = V.view(after, v);
      const x = J.reduce(leanAt(g, v), a, s);
      assert.ok(!x.error, x.error);
      for(const e of mine){
        const where = o => JSON.stringify(o.sides[e.owner]).includes('"uid":' + JSON.stringify(e.card.uid));
        assert.equal(where(x.state), where(want), "the revealed card stands where the referee's view shows it");
      }
      const bare = {...a}; delete bare.rv;
      const y = J.reduce(leanAt(g, v), bare, s);
      if(y.error || JSON.stringify(y.state.sides[1 - v]) !== JSON.stringify(x.state.sides[1 - v])) fixed++;
    }
  }
  assert.ok(fixed >= 1, "steps the reveal changes for the observer: " + fixed);
});
test("reveal: a draw is never revealed; a reveal naming the wrong card at its slot is refused", () => {
  const DR = drs();
  for(const {g, a, s, after} of DR) for(const e of a.rv){
    const hidAfter = V.hiddenUids(after, 1 - e.owner);
    assert.ok(!hidAfter.has(String(e.card.uid)), "every revealed card is public after the step");
  }
  const {g, a, s} = DR[0], e = a.rv.find(x => x.zone === "deck"), sd = g.sides[e.owner];
  const other = sd.deck.find((c, i) => i !== e.i && c.uid !== e.card.uid);
  const lie = {...a, rv: a.rv.map(x => x === e ? {...x, card: other} : x)};
  assert.match(J.legal(g, lie, s) || "", /not at its slot/);
  assert.match(J.legal(g, {...a, rv: "x"}, s) || "", /not a list/);
});

/* M13 S2e part 2: EACH OWNER ITS OWN CARDS. On two phones no state is whole: the actor stamps the reveals of its
   own cards from its lean state as it sends, the other seat answers with its own (the round trip), and the two
   parts together are the referee's `rv`. Neither part ever names the other seat's card. */
const rvKey = rv => (rv || []).map(e => e.owner + e.zone + e.i + ":" + e.card.uid).sort().join(",");
function ownParts(g, a, s){
  const bare = {...a}; delete bare.rv;
  const ra = J.ownReveals(leanAt(g, s), bare, s);
  const rb = J.ownReveals(leanAt(g, 1 - s), ra.length ? {...bare, rv: ra} : bare, s);
  return {ra, rb};
}
test("ownReveals: the actor's part and the other seat's answer together are the referee's rv; each names only its own cards", () => {
  const DR = drs();
  let answered = 0;
  for(const {g, a, s} of DR){
    const {ra, rb} = ownParts(g, a, s);
    assert.ok(ra.every(e => e.owner === s), "the actor names only its own cards");
    assert.ok(rb.every(e => e.owner === 1 - s), "the answer names only the answering seat's cards");
    assert.equal(rvKey(ra.concat(rb)), rvKey(a.rv), "owner-stamped = referee-stamped");
    if(rb.length) answered++;
  }
  assert.ok(answered >= 1, "steps that needed the other seat's answer: " + answered);
});
test("ownReveals: a full state (no viewSeat) or a refused action stamps nothing", () => {
  const {g, a, s} = drs()[0];
  assert.deepEqual(J.ownReveals(g, a, s), []);
  assert.deepEqual(J.ownReveals(leanAt(g, s), {t: "nonsense"}, s), []);
});
/* A PRIVATE LOOK the step gives the foe (Azalea's "Whose deck do you look at?": `revealed._to`): the owner's own
   re-viewed state masks it, so the owner's part is computed before the re-view — else this card is never sent. */
test("ownReveals: a look at the foe's deck top is sent by the deck's owner (the round trip)", () => {
  let g = {...S.match("prism", "azalea", "lean262", 0), lean: true}, hit = null;
  for(let k = 0; k < 300 && !g.over && !hit; k++){
    let moved = false;
    for(const s of [0, 1]){
      const a = J.seal(g, SP.act(g, s, {search: false}), s); if(!a) continue;
      const r = J.reduce(g, a, s); if(r.error) continue;
      if(g.prompt && /Whose deck/.test(g.prompt.title || "") && a.t === "promptConfirm"){
        const full = J.reveals(g, a, s);
        if((full.rv || []).some(e => e.owner !== s)) hit = {g, a, s, full};
      }
      g = r.state; moved = true; break;
    }
    if(!moved) break;
  }
  assert.ok(hit, "Azalea looks at the foe's deck top");
  const {ra, rb} = ownParts(hit.g, hit.a, hit.s);
  assert.ok(rb.some(e => e.owner === 1 - hit.s && e.zone === "deck"), "the deck's owner answers with the looked-at card");
  assert.equal(rvKey(ra.concat(rb)), rvKey(hit.full.rv));
});

test("a pending's candidate uids (a charge's hand cards) are carrier placeholders to the other seat; the owner's answer names its card again", () => {
  /* M13 S2 (lean spike, `pending`): a real uid is a decklist index, so a bare uid list NAMES the cards */
  let found = null;
  for(let seed = 1; seed < 40 && !found; seed++){
    let g = S.match("azalea", "boltyn", "pend" + seed, seed % 2);
    for(let k = 0; k < 600 && !g.over && !found; k++){
      if(g.pending && Array.isArray(g.pending.uids)){
        const o = 1 - g.pending.seat, hid = V.hiddenUids(g, o);
        if(g.pending.uids.some(u => hid.has(String(u)))){ found = {g, o, hid}; break; }
      }
      let moved = false;
      for(const s of [0, 1]){ const a = SP.act(g, s, {search: false}); if(!a) continue; const r = J.reduce(g, a, s); if(r.error) continue; g = r.state; moved = true; break; }
      if(!moved) break;
    }
  }
  assert.ok(found, "fixture: self-play opened a pending listing hidden hand cards");
  const {g, o, hid} = found, p = g.pending, vo = V.view(g, o);
  assert.ok(!vo.pending.uids.some(u => hid.has(String(u))), "no hidden card's uid reaches the other seat");
  const k = p.uids.findIndex(u => hid.has(String(u))), r = hid.get(String(p.uids[k]));
  assert.equal(vo.pending.uids[k], "?" + p.seat + "x", "the carrier placeholder: it says no slot");
  assert.deepEqual(V.view(g, p.seat).pending.uids, p.uids, "the seat it is addressed to sees its cards");
  /* the owner picks that card: on the other seat's lean state the reveal lands it and the pick is legal */
  const a = J.reveals(g, {t: g.pending.kind, uid: p.uids[k]}, p.seat);
  const lean = {...V.view(g, o, true), lean: true};
  const r2 = J.reduce(lean, a, p.seat);
  assert.ok(!r2.error, "the observer accepts the owner's pick: " + r2.error);
});
