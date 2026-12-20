#!/usr/bin/env node
/* THE COACH-VS-RULES CENSUS (R21). R18, R19 and R20 each wrote this by hand (LESSONS.md "R19", "R20"): on a hero's
   first turn, where does the Coach (the search: `SP.explain(g, 0, {search: true})`) call a different move than the
   rule policy (`SP.act(g, 0, {search: false})`), and with which key? A row the search and the primer disagree on is
   where a newbie hears two voices.

     node tools/coachcensus.js [hero|all] [seeds=20]

   States: `match(hero, foe, seed, 0)` for foes = the hero itself + bravo/kayo/viserai, seeds 0..N-1. Per hero it
   prints the states, how many differ, and the top 3 "search move | key" rows. Names come from the search's own
   words (`SP.moveLine`), which already read gear (`g.sides[0].gear`) for an activation. */
"use strict";
const {match, W, SP} = require("./selfplay.js");

const FOES = ["bravo", "kayo", "viserai"];
/* The keys the search picks for itself (laWhy). A differing row carrying one of these is a GENERIC word: the call
   says "lands more damage" without saying why this card. */
const GENERIC = /^la(Hit|Keep|Safe|Board|BoardEven|BoardFoe|BoardSpend|BoardFoeSpend)$/;

function census(hero, seeds){
  const foes = [hero].concat(FOES.filter(f => f !== hero));
  const rows = new Map();
  let states = 0, differ = 0, generic = 0;
  for(const foe of foes) for(let s = 0; s < seeds; s++){
    const g = match(hero, foe, s, 0);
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
  return {hero, states, differ, generic, top};
}

function lines(c, k){
  const out = [c.hero + ": " + c.states + " states, " + c.differ + " differ (" + c.generic + " on a generic key)"];
  c.top.slice(0, k || 3).forEach(r => out.push("  " + r.n + "x  " + r.move + " | " + (r.key || "-") +
                                               "   (rules: " + r.rules + ")"));
  return out;
}

if(require.main !== module){ module.exports = {census, lines, FOES, GENERIC}; return; }

const arg = process.argv[2] || "all";
const seeds = +(process.argv[3] || 20);
const heroes = arg === "all" ? W.HEROES.map(h => h.k) : arg.split(",").map(x => x.trim()).filter(Boolean);
if(!heroes.length || heroes.some(h => !W.HEROES.find(x => x.k === h))){
  console.error("unknown hero: " + arg + " (heroes: " + W.HEROES.map(h => h.k).join(", ") + ")"); process.exit(2);
}
const all = heroes.map(h => census(h, seeds));
all.forEach(c => console.log(lines(c).join("\n")));
const worst = all.slice().sort((a, b) => b.generic - a.generic)[0];
console.log("most generic: " + worst.hero + " (" + worst.generic + " of " + worst.states + ")");
