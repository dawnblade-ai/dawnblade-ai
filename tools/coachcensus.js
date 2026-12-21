#!/usr/bin/env node
/* THE COACH-VS-RULES CENSUS (R21). R18, R19 and R20 each wrote this by hand (LESSONS.md "R19", "R20"): on a hero's
   first turn, where does the Coach (the search: `SP.explain(g, 0, {search: true})`) call a different move than the
   rule policy (`SP.act(g, 0, {search: false})`), and with which key? A row the search and the primer disagree on is
   where a newbie hears two voices.

     node tools/coachcensus.js [hero|all] [seeds=20] [--turn N]

   `--turn N` (R28): the hero's OWN Nth turn (game turn 2N-1: the turn counter counts both seats), reached by both
   seats playing the rule policy through `judge.reduce` (selfplay.js's loop) until seat 0 first holds priority in
   that turn's action phase. A game that ends first is skipped (counted in `ended`). N=1 is the dealt state, as before.

   States: `match(hero, foe, seed, 0)` for foes = the hero itself + bravo/kayo/viserai, seeds 0..N-1. Per hero it
   prints the states, how many differ, and the top 3 "search move | key" rows. Names come from the search's own
   words (`SP.moveLine`), which already read gear (`g.sides[0].gear`) for an activation. */
"use strict";
const {match, W, SP, J} = require("./selfplay.js");

/* Play both seats with the rule policy until the hero's Nth own turn opens its action phase with seat 0 holding
   priority; null if the game ends (or stalls) first. */
function reach(g, n){
  const want = 2 * (n || 1) - 1;
  const at = x => x.turn === want && x.turnPlayer === 0 && x.phase === "action" && x.priority === 0;
  for(let i = 0; i < 4000 && !at(g); i++){
    if(g.over || g.turn > want) return null;
    let moved = false;
    for(const s of [0, 1]){
      if(at(g)) break;
      const a = SP.act(g, s, {search: false});
      if(!a) continue;
      const out = J.reduce(g, a, s);
      if(out.error) continue;
      g = out.state; moved = true;
    }
    if(!moved) return null;
  }
  return at(g) && !g.over ? g : null;
}

const FOES = ["bravo", "kayo", "viserai"];
/* The keys the search picks for itself (laWhy). A differing row carrying one of these is a GENERIC word: the call
   says "lands more damage" without saying why this card. */
const GENERIC = /^la(Hit|Keep|Safe|Board|BoardEven|BoardFoe|BoardSpend|BoardFoeSpend)$/;

function census(hero, seeds, turn){
  const foes = [hero].concat(FOES.filter(f => f !== hero));
  const rows = new Map();
  let states = 0, differ = 0, generic = 0, ended = 0;
  for(const foe of foes) for(let s = 0; s < seeds; s++){
    const g = reach(match(hero, foe, s, 0), turn);
    if(!g){ ended++; continue; }
    states++;
    const r = SP.act(g, 0, {search: false});
    const e = SP.explain(g, 0, {search: true});
    const same = JSON.stringify(r || null) === JSON.stringify(e.action || null);
    if(same) continue;
    differ++;
    if(GENERIC.test(e.key || "")) generic++;
    const k = (SP.moveLine(g, 0, e.action) || "(no action)") + " | " + (e.key || "-");
    const row = rows.get(k) || {move: SP.moveLine(g, 0, e.action) || "(no action)", key: e.key || null, n: 0,
                                rules: new Map()};
    row.n++;
    const rl = SP.moveLine(g, 0, r) || "(no action)";
    row.rules.set(rl, (row.rules.get(rl) || 0) + 1);
    rows.set(k, row);
  }
  const top = [...rows.values()].sort((a, b) => b.n - a.n || (a.move + a.key < b.move + b.key ? -1 : 1))
    .map(r => ({move: r.move, key: r.key, n: r.n,
                rules: [...r.rules.entries()].sort((a, b) => b[1] - a[1])[0][0]}));
  const c = {hero, states, differ, generic, top};
  if(turn > 1){ c.turn = turn; c.ended = ended; }
  return c;
}

function lines(c, k){
  const out = [c.hero + (c.turn ? " T" + c.turn : "") + ": " + c.states + " states, " + c.differ + " differ (" +
               c.generic + " on a generic key)" + (c.ended ? ", " + c.ended + " ended before" : "")];
  c.top.slice(0, k || 3).forEach(r => out.push("  " + r.n + "x  " + r.move + " | " + (r.key || "-") +
                                               "   (rules: " + r.rules + ")"));
  return out;
}

if(require.main !== module){ module.exports = {census, lines, reach, FOES, GENERIC}; return; }

const argv = process.argv.slice(2), ti = argv.indexOf("--turn");
const turn = ti >= 0 ? +argv.splice(ti, 2)[1] : 1;
if(!(turn >= 1 && turn % 1 === 0)){ console.error("--turn wants a whole number >= 1"); process.exit(2); }
const arg = argv[0] || "all";
const seeds = +(argv[1] || 20);
const heroes = arg === "all" ? W.HEROES.map(h => h.k) : arg.split(",").map(x => x.trim()).filter(Boolean);
if(!heroes.length || heroes.some(h => !W.HEROES.find(x => x.k === h))){
  console.error("unknown hero: " + arg + " (heroes: " + W.HEROES.map(h => h.k).join(", ") + ")"); process.exit(2);
}
const all = heroes.map(h => census(h, seeds, turn));
all.forEach(c => console.log(lines(c).join("\n")));
const worst = all.slice().sort((a, b) => b.generic - a.generic)[0];
console.log("most generic: " + worst.hero + " (" + worst.generic + " of " + worst.states + ")");
