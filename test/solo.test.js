/* test/solo.test.js — A DRAFT AGAINST THE COMPUTER (B8): ui/solo.js `chair` over engine/draft.js, on a clock of its own. What is asked: every word is a legal one,
   the computer's secret choice is sealed before it can see yours, its eyes say nothing false, a seed is an evening, and nothing runs on after you left. */
"use strict";
const { test } = require("node:test"), assert = require("node:assert");
const DR = require("../engine/draft.js"), RNG = require("../engine/rng.js"), S = require("../ui/solo.js"), T = require("../data/matchups.js"), KEYS = T.heroes.slice();

/* a clock the drill turns: {setTimeout, clearTimeout, run(): the next thing due, now, open} */
function clock(){ let id = 0, now = 0; const l = new Map();
  return { setTimeout: (f, ms) => { l.set(++id, { at: now + ms, f }); return id; }, clearTimeout: i => { l.delete(i); }, get now(){ return now; }, get open(){ return l.size; },
    run(){ let k = null; for(const [i, x] of l) if(k == null || x.at < l.get(k).at) k = i; if(k == null) return false; const x = l.get(k); l.delete(k); now = x.at; x.f(); return true; } }; }
const chance = s => () => (s = s * 16807 % 2147483647) / 2147483647;
/* a whole evening: `me(d, can)` says my word; `each(net, ck)` sees every change */
function evening(seed, me, each, o){ const ck = clock(), rnd = chance(seed + 9), net = S.chair({ pool: KEYS, seed: "e" + seed, table: T, rand: rnd, env: ck, ...o }); if(each) net.on(() => each(net, ck));
  for(let i = 0; i < 400; i++){ const d = net.draft(); if(DR.stepOf(d).k === "done") break; if(DR.stepOf(d).k !== "open" && DR.waitingOn(d).indexOf(0) >= 0){ const why = net.draftSay((me || ((d, can) => can[Math.floor(rnd() * can.length)]))(d, DR.legal(d, 0))); assert.equal(why, null, "seed " + seed + ": " + why); } else assert.ok(ck.run(), "seed " + seed + ": the computer says nothing at " + DR.stepOf(d).k); }
  return { net, ck, d: net.draft() }; }

test("two hundred evenings: each ends in a draft that the rules accept from the first word to the last, and both sit down with a hero of their three", () => {
  let mine = 0; const played = new Set();
  for(let s = 1; s <= 200; s++){ const { d } = evening(s); assert.equal(DR.stepOf(d).k, "done", "seed " + s); mine += d.winner === 0;
    let e = DR.newDraft({ pool: KEYS, winner: d.winner }); for(const w of d.log){ const r = DR.reduce(e, DR.word(e, w.seat, w.x)); assert.equal(r.error, null); e = r.state; } assert.deepEqual(e.log, d.log);
    const r = DR.result(d); for(const k of [0, 1]) assert.ok(DR.holds(d, k).includes(r.heroes[k])); played.add(r.heroes[1]); }
  assert.ok(mine > 70 && mine < 130, "either wins the flip: " + mine); assert.ok(played.size >= 10, "the computer plays many heroes: " + played.size);
});

test("the computer seals its choice before yours can be read, and never opens first", () => {
  for(let s = 1; s <= 40; s++){ const order = [];
    evening(s, null, net => { const d = net.draft(), k = JSON.stringify([d.seals && d.seals.map(Boolean), d.open.map(Boolean)]); if(DR.stepOf(d).k === "choice" || DR.stepOf(d).k === "open" || DR.stepOf(d).k === "done") if(order[order.length - 1] !== k) order.push(k); if(DR.stepOf(d).k === "open") assert.match(net.draftSay(DR.holds(d, 0)[0]), /not waiting/, "both are sealed: nobody changes their mind"); });
    const o = order.map(x => JSON.parse(x)); assert.ok(o.length >= 2, "seen: " + order.join(" ")); for(const [seals, open] of o) if(open[0] || open[1]) assert.ok(seals[0] && seals[1], "nothing opens before both are sealed: " + order.join(" ")); }
  /* and what it chose does not hang on what I choose: same seed, another hero of mine, the same answer */
  for(let s = 1; s <= 40; s++){ const by = i => evening(s, (d, can) => DR.stepOf(d).k === "choice" ? can[i] : can[0]).d, a = by(0), b = by(2); assert.deepEqual(a.log, b.log); assert.notEqual(DR.result(a).heroes[0], DR.result(b).heroes[0]); assert.equal(DR.result(a).heroes[1], DR.result(b).heroes[1], "seed " + s); }
});

test("the same three once more (J550): the board stands at the secret choice, word for word; the computer chooses anew; what does not hold is another evening", () => {
  const said = d => ({ winner: d.winner, log: d.log.map(e => ({ seat: e.seat, x: e.x })) }), bare = d => d.log.map(e => [e.k, e.seat, e.x]); let other = 0;
  for(let s = 1; s <= 40; s++){ const a = evening(s).d, was = JSON.parse(JSON.stringify(said(a))), ck = clock(), net = S.chair({ pool: KEYS, seed: "f" + s, was, table: T, rand: chance(s), env: ck });
    assert.equal(DR.stepOf(net.draft()).k, "choice"); assert.deepEqual(bare(net.draft()), bare(a)); assert.deepEqual(net.draft().open, [null, null], "nobody has chosen yet");
    const b = evening("f" + s, (d, can) => can[1], null, { was }).d; assert.deepEqual(bare(b), bare(a)); assert.equal(DR.result(b).first, DR.result(a).first, "who starts stays"); assert.equal(DR.result(b).heroes[0], DR.holds(a, 0)[1]); assert.ok(DR.holds(a, 1).includes(DR.result(b).heroes[1])); other += DR.result(a).heroes[1] !== DR.result(b).heroes[1]; }
  assert.ok(other >= 5, "the computer does not always send the same hero again: " + other + " of 40");
  const good = said(evening(3).d); for(const bad of [{ winner: 0, log: good.log.slice(0, 11) }, { winner: 1 - good.winner, log: good.log }, { winner: good.winner, log: good.log.map((e, i) => i === 11 ? { seat: e.seat, x: "nobody" } : e) }, { winner: 0, log: null }, { winner: 0 }, {}, { winner: 0, log: [null, 7] }]) assert.equal(S.chair({ pool: KEYS, seed: "g", was: bad, table: T, rand: chance(1), env: clock() }).draft().log.length, 0, JSON.stringify(bad).slice(0, 80));
});

test("its eyes: on heroes that are still open, only while the word is its own, and the last look is the hero it takes", () => {
  let looks = 0, others = 0;
  for(let s = 1; s <= 60; s++){ let was = null, n = 0;
    evening(s, null, net => { const d = net.draft(), e = net.eyes(); if(e){ looks++; assert.deepEqual(DR.waitingOn(d), [1]); assert.ok(DR.legal(d, 1).includes(e), e); was = e; n = d.log.length; }
      else if(was && d.log.length === n + 1){ const w = d.log[n]; assert.equal(w.seat, 1); if(w.x !== null) assert.equal(w.x, was, "it takes what it looked at last"); was = null; } if(e && was && e !== was) others++; }); }
  assert.ok(looks > 500, "it looks at " + looks);
});

test("a seed is an evening: the same twice, and another one is another; the computer breathes, and a rate of nought waits for nothing", () => {
  const a = evening(7).d, b = evening(7).d; assert.deepEqual(a.log, b.log); assert.deepEqual(DR.result(a), DR.result(b)); assert.ok(new Set([1, 2, 3, 4, 5, 6].map(s => JSON.stringify(evening(s, (d, can) => can[0]).d.log))).size >= 5);
  const full = evening(7).ck.now, none = evening(7, null, null, { rate: 0 }).ck.now; assert.equal(none, 0); assert.ok(full > 4000 && full < 12000, "all its breaths together: " + full + " ms");
  /* never longer than a person waits (J544: past 1.5 s a word begins to drag), never at once */
  let worst = 0; for(let s = 1; s <= 40; s++){ let last = 0, n = 0; evening(s, null, (net, ck) => { const d = net.draft(); if(d.log.length !== n){ if(d.log[d.log.length - 1].seat === 1) worst = Math.max(worst, ck.now - last); n = d.log.length; last = ck.now; } }); } assert.ok(worst > 500 && worst <= 1550, worst + " ms");
});

test("out of turn, twice, or not open: refused, and nothing changes; a page that is left leaves no clock behind", () => {
  const ck = clock(), net = S.chair({ pool: KEYS, seed: "e2", table: T, rand: chance(5), env: ck }); let at = JSON.stringify(net.draft()); while(DR.waitingOn(net.draft())[0] !== 1 && net.draft().log.length < 12){ net.draftSay(DR.legal(net.draft(), 0)[0]); } at = JSON.stringify(net.draft());
  assert.match(net.draftSay("kayo"), /not waiting/); assert.equal(JSON.stringify(net.draft()), at); while(DR.waitingOn(net.draft())[0] !== 0) ck.run(); at = JSON.stringify(net.draft()); assert.equal(net.draftSay("nobody-at-all"), "not now"); assert.equal(JSON.stringify(net.draft()), at);
  while(DR.waitingOn(net.draft())[0] !== 1) net.draftSay(DR.legal(net.draft(), 0)[0]); assert.ok(ck.open > 0); let told = 0; net.on(() => told++); net.dispose(); assert.equal(ck.open, 0); assert.match(net.draftSay("play-first"), /not waiting/); assert.equal(told, 0);
});

test("a taste: a number for each hero, small, the same from the same seed; with none the computer plays by the table alone", () => {
  const a = DR.tasteOf(KEYS, RNG.make("x")), b = DR.tasteOf(KEYS, RNG.make("x")), c = DR.tasteOf(KEYS, RNG.make("y")); assert.deepEqual(a.taste, b.taste); assert.notDeepEqual(a.taste, c.taste); assert.deepEqual(Object.keys(a.taste).sort(), KEYS.slice().sort());
  const v = Object.values(a.taste); assert.ok(v.every(x => Math.abs(x) <= 30) && Math.max(...v) - Math.min(...v) > 20); assert.notDeepEqual(a.rng, RNG.make("x"));
  /* the table's three strongest are banned every time without one; with one, not always the same three */
  const bans = taste => { const n = {}; for(let i = 0; i < 60; i++){ let s = DR.newDraft({ pool: KEYS, winner: 0 }), rng = RNG.make(i + 1); const t = taste ? DR.tasteOf(KEYS, rng) : null; if(t) rng = t.rng;
      while(s.log.length < 6){ const k = DR.waitingOn(s)[0], x = DR.draftAct(s, k, T, rng, t && t.taste); rng = x.rng; s = DR.reduce(s, DR.word(s, k, x.x)).state; } DR.banned(s).forEach(h => { n[h] = (n[h] || 0) + 1; }); } return Object.keys(n).length; };
  const plain = bans(false), liked = bans(true); assert.ok(liked >= plain + 4, "banned at all: " + plain + " without, " + liked + " with");
});
