#!/usr/bin/env node
/* ============================================================
   THE SILENCE CENSUS (J55 part 3, v8.05) — what the table does without a word.

   Self-play games (the policy in both seats, through `engine/local.js` exactly as
   test/announce.test.js drives them). For every accepted step it asks
   `engine/announce.js` `say(step, viewer)` what the table hears, and compares it
   with what changed in PUBLIC (what BOTH seats may see: `view.hiddenUids`):

     SILENT STEPS   a step with a public change and no line at all, counted by the
                    kind of change (graveyard, banish, soul, equipment, the board,
                    counters, the arsenal, the combat chain closing, intellect, …)
     UNSAID LINES   the engine's shared feed lines that `say` drops (neither the
                    effect voice nor the event voice, and not QUIET), by SHAPE
                    (names, numbers and quotes levelled), so one missing pattern
                    is one row

   It prints the top rows of each. It changes nothing: a census, for choosing which
   silences to give a line (announce.js's EVENTS) and for proving one is gone.

   USE   node tools/silence.js [games=24] [top=10]
         SIL_JSON=1 node tools/silence.js     the tables as JSON (for a drill)
         node tools/silence.js --said [games=17] [part] [of]     THE OTHER SIDE (v9.15): every sentence the notice pile DOES say
                    (ui/announce-view.js -> ui/notices.js toReader), by shape, one example each, both readers. Read it line by line after a card or a
                    feed line changes: a rule note, a lost space or an engine word shows here at once. `part of` = a share, to run four side by side
   ============================================================ */
"use strict";
const A = require("../engine/announce.js");
const L = require("../engine/local.js");
const J = require("../engine/judge.js");
const SP = require("../engine/sparring.js");
const V = require("../engine/view.js");
const B = require("../engine/build.js");
const C = require("../engine/cards.js");
const G = require("../engine/game.js");
const RNG = require("../engine/rng.js");
const X = require("../test/helpers/extract.js");

const DATA = X.loadData();
const DB = C.buildMaps(X.readPool().filter(c => c && c.name).map(C.mapDbCard));
J.setDb(DB);   /* as the page does: without it no token is made and no hero turns over */

function match(k0, k1, seed){
  const h0 = DATA.HEROES.find(h => h.k === k0), h1 = DATA.HEROES.find(h => h.k === k1);
  const ctr = {n: 0};
  let rng = RNG.make(seed);
  const b0 = B.buildSideDefault(h0, G.parseDeck(DATA.DECKS[h0.k]), DB, rng, ctr); rng = b0.rng;
  const b1 = B.buildSideDefault(h1, G.parseDeck(DATA.DECKS[h1.k]), DB, rng, ctr); rng = b1.rng;
  return J.newMatch({builds: [b0.b, b1.b], names: [h0.n, h1.n], heroKeys: [h0.k, h1.k], rng, first: seed & 1, tokSeq: ctr.n});
}
function play(k0, k1, seed, onStep){
  const s = L.createLocal({seat: 0, state: match(k0, k1, seed), reduce: J.reduce, legal: J.legal,
    policy: (st, i) => SP.act(st, i), onStep});
  s.start();
  for(let i = 0; i < 4000 && !s.state().over; i++){
    const a = SP.act(s.state(), 0); if(!a) break;
    if(s.submit(a)) break;
  }
  return s.state();
}

/* WHAT CHANGED IN PUBLIC between two states: [kind] (one entry per kind). A card zone counts only the cards both seats see
   (a card leaving a hidden hand for the graveyard is public once it lands there). */
const ids = (xs, pub) => (xs || []).filter(c => c && pub(c)).map(c => String(c.uid)).sort().join(",");
const brd = sd => (sd.board || []).map(b => String(b && (b.uid != null ? b.uid : b.card && b.card.uid))).sort().join(",");
const ctr = o => JSON.stringify(Object.keys(o || {}).sort().map(k => [k, o[k]]));
const gearCtr = sd => JSON.stringify((sd.gear || []).map(c => c && [c.uid, c.counters || c.ctr || null, c.tapped || c.destroyed || null]));
const brdCtr = sd => JSON.stringify((sd.board || []).map(b => b && [b.uid, b.counters || null, b.tapped || null, b.life != null ? b.life : null]));
function publicChanges(prev, next){
  const h = [0, 1].map(v => V.hiddenUids(next, v)), hp = [0, 1].map(v => V.hiddenUids(prev, v));
  const pubN = c => c.uid != null && !h[0].has(String(c.uid)) && !h[1].has(String(c.uid));
  const pubP = c => c.uid != null && !hp[0].has(String(c.uid)) && !hp[1].has(String(c.uid));
  const out = new Set();
  for(let i = 0; i < 2; i++){
    const a = prev.sides[i] || {}, b = next.sides[i] || {};
    for(const z of ["grave", "banish", "soul", "gear", "intimidated"]){
      const before = ids(a[z], pubP), after = ids(b[z], pubN);
      if(before === after) continue;
      const nb = before ? before.split(",").length : 0, na = after ? after.split(",").length : 0;
      out.add(z + (na > nb ? " +" : na < nb ? " −" : " ~"));
    }
    if(brd(a) !== brd(b)) out.add("board " + ((b.board || []).length > (a.board || []).length ? "+" : "−"));
    else if(brdCtr(a) !== brdCtr(b)) out.add("board state");
    if(gearCtr(a) !== gearCtr(b) && ids(a.gear, pubP) === ids(b.gear, pubN)) out.add("gear state");
    if(ctr(a.counters) !== ctr(b.counters)) out.add("hero counters");
    if(!!a.arsenal !== !!b.arsenal) out.add("arsenal " + (b.arsenal ? "+" : "−"));
    if((a.int | 0) !== (b.int | 0)) out.add("intellect");
    if(!!a.marked !== !!b.marked) out.add("marked " + (b.marked ? "+" : "−"));
    if(!!a.heroTapped !== !!b.heroTapped) out.add("hero tapped");
    if((a.hand || []).length !== (b.hand || []).length && !(prev.step !== next.step && next.step === "start")) out.add("hand size");
    if((a.deck || []).length !== (b.deck || []).length) out.add("deck size");
  }
  if((prev.chain || []).length > 0 && (next.chain || []).length === 0) out.add("chain closed");
  return [...out];
}

/* a feed line's SHAPE: the names and numbers that vary levelled, so one pattern is one row */
function shape(t, g){
  let s = String(t || "");
  const names = new Set();
  for(const sd of g.sides || []){
    if(sd.name) names.add(String(sd.name));
    for(const z of ["hand", "grave", "pitch", "banish", "soul", "gear", "deck", "intimidated"]) for(const c of sd[z] || []) if(c && c.name) names.add(String(c.name));
    if(sd.arsenal && sd.arsenal.name) names.add(String(sd.arsenal.name));
    for(const b of sd.board || []){ const c = b && (b.card || b); if(c && c.name) names.add(String(c.name)); }
  }
  [...names].sort((x, y) => y.length - x.length).forEach(n => { if(n.length > 2) s = s.split(n).join("‹N›"); });
  return s.replace(/“[^”]*”/g, "“…”").replace(/\d+/g, "#").slice(0, 120);
}

function census(games){
  const heroes = DATA.HEROES.filter(h => h.k && DATA.DECKS[h.k] && !/dummy/i.test(h.k + " " + (h.n || ""))).map(h => h.k);
  const bundles = new Map(), silent = new Map(), unsaid = new Map(), example = new Map();
  let steps = 0, changed = 0, quiet = 0;
  for(let gi = 0; gi < games; gi++){
    const k0 = heroes[gi % heroes.length], k1 = heroes[(gi * 7 + 3) % heroes.length];
    play(k0, k1, 1000 + gi, e => {
      steps++;
      const lines = A.say(e, 0), ch = publicChanges(e.prev, e.next);
      if(ch.length) changed++;
      if(ch.length && !lines.length){
        quiet++;
        const combo = ch.join(" & ");
        bundles.set(combo, (bundles.get(combo) || 0) + 1);
        if(!example.has("b:" + combo)) example.set("b:" + combo, (e.next.feed || []).slice((e.prev.feed || []).length).map(f => typeof f === "string" ? f : f && f.t).join(" | ").slice(0, 160) + "  [" + e.action.t + " by " + e.seat + "]");
        for(const k of ch){ silent.set(k, (silent.get(k) || 0) + 1); if(!example.has("s:" + k)) example.set("s:" + k, (e.next.feed || []).slice((e.prev.feed || []).length).map(f => typeof f === "string" ? f : f && f.t).join(" | ").slice(0, 160)); }
      }
      const pf = e.prev.feed || [], nf = e.next.feed || [], to = e.next.feedTo || {};
      for(let i = pf.length; i < nf.length; i++){
        if(to[i] != null) continue;
        const t = typeof nf[i] === "string" ? nf[i] : nf[i] && (nf[i].t || nf[i].text) || "";
        const m = A.effectVoice(t);
        if(m && !A.quietLine(m[2].trim())) continue;
        if(m) continue;                                   /* quiet by design */
        if(A.eventVoice(t)) continue;
        const sh = shape(t, e.next);
        unsaid.set(sh, (unsaid.get(sh) || 0) + 1);
        if(!example.has("u:" + sh)) example.set("u:" + sh, t.slice(0, 160));
      }
    });
  }
  const top = (m, p) => [...m.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, n]) => ({k, n, eg: example.get(p + k) || ""}));
  return {games, steps, changed, quiet, bundles: top(bundles, "b:"), silent: top(silent, "s:"), unsaid: top(unsaid, "u:")};
}

/* every sentence the pile says: [{n, eg}] by shape */
function said(games, part, of){
  const AV = require("../ui/announce-view.js"), N = require("../ui/notices.js"), out = new Map();
  const heroes = DATA.HEROES.filter(h => h.k && DATA.DECKS[h.k] && !/dummy/i.test(h.k + " " + (h.n || ""))).map(h => h.k), H = heroes.length;
  for(let g = part | 0; g < games; g += of || 1){
    const a = heroes[g % H], b = heroes[(g * 7 + 3 + Math.floor(g / H)) % H]; if(a === b) continue;
    play(a, b, 1000 + g, st => [0, 1].forEach(v => AV.beatsFor(st, v).forEach(d => {
      const n = N.noticeOf(d, s => s === v ? "YOU" : String(st.next.sides[s].name).split(/[ ,]/)[0].toUpperCase()); if(!n || !n.fx) return;
      const k = shape(n.line, st.next), o = out.get(k); if(o) o.n++; else out.set(k, {n: 1, eg: n.label + " | " + n.line}); })));
  }
  return [...out.values()].sort((a, b) => b.n - a.n);
}

if(require.main === module && process.argv[2] === "--said"){
  said(+process.argv[3] || 17, +process.argv[4] || 0, +process.argv[5] || 1).forEach(o => console.log(String(o.n).padStart(5) + "  " + o.eg));
  process.exit(0);
}
if(require.main === module){
  const games = +process.argv[2] || 24, n = +process.argv[3] || 10;
  const r = census(games);
  if(process.env.SIL_JSON){ console.log(JSON.stringify(r, null, 1)); process.exit(0); }
  console.log(`SILENCE CENSUS — ${r.games} games, ${r.steps} steps; ${r.changed} changed something public, ${r.quiet} of them said nothing`);
  console.log(`\nSILENT STEPS (a public change, no line), by kind — top ${n}:`);
  r.silent.slice(0, n).forEach(x => console.log(`  ${String(x.n).padStart(6)}  ${x.k.padEnd(16)} e.g. ${x.eg || "(no feed line)"}`));
  console.log(`\nSILENT STEPS, by what changed together — top ${n}:`);
  r.bundles.slice(0, n).forEach(x => console.log(`  ${String(x.n).padStart(6)}  ${x.k}\n          e.g. ${x.eg || "(no feed line)"}`));
  console.log(`\nUNSAID FEED LINES (shared, not voiced), by shape — top ${n}:`);
  r.unsaid.slice(0, n).forEach(x => console.log(`  ${String(x.n).padStart(6)}  ${x.k}\n          e.g. ${x.eg}`));
}
module.exports = {census, publicChanges, shape, said};
