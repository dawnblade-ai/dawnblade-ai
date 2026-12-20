#!/usr/bin/env node
/* THE SEAT SCREEN (R11a, v8.71): every AI policy gate in engine/sparring.js A/B'd on ONE hero's own seat.
   node tools/seatscreen.js <hero> [seeds=12] [jobs=4] [gate,gate,...]
   For each gate: `<GATE>=none` vs `<GATE>=<hero>`, `tools/tourney.js <hero> '' <seeds>` (TOURNEY_S0 is passed through,
   so `TOURNEY_S0=12` screens the second sample). Prints one line per gate, sorted by the hero's wins gained.
   Run it from a worktree snapshot (CLAUDE.md "The AI"): the arms read the files as they are when each starts.
   A subGate set to <hero> turns the fix off for the foe too, so compare the two arms, never an arm to the shipped baseline
   (LESSONS.md "R11a"). The tutorial bar (ui/tips.js PLANS): +5 of 192 on the hero's own seat, every foe, 12+ seeds. */
const fs = require("fs"), path = require("path"), {spawn} = require("child_process");
const [hero, seedsArg, jobsArg, only] = process.argv.slice(2);
if(!hero){ console.error("usage: node tools/seatscreen.js <hero> [seeds=12] [jobs=4] [gate,gate,...]"); process.exit(2); }
const seeds = +(seedsArg || 12), jobs = +(jobsArg || 4);
const src = fs.readFileSync(path.join(__dirname, "..", "engine", "sparring.js"), "utf8");
const all = [...new Set((src.match(/(?:subGate|seatGate)\("SPX[A-Z0-9]+"/g) || []).map(s => s.match(/SPX[A-Z0-9]+/)[0]))].sort();
const gates = only ? only.split(",").filter(Boolean) : all;
if(!gates.length){ console.error("no gates found: the reader above no longer matches sparring.js"); process.exit(2); }
const arms = [];
gates.forEach(g => ["none", hero].forEach(v => arms.push({g, v})));
const wins = {};
function run(arm){
  return new Promise(res => {
    let out = "";
    const p = spawn(process.execPath, [path.join(__dirname, "tourney.js"), hero, "", String(seeds)],
      {env: {...process.env, [arm.g]: arm.v}});
    p.stdout.on("data", d => out += d); p.stderr.on("data", () => {});
    p.on("close", () => {
      const line = (out.match(/^WINS:.*$/m) || [""])[0];
      const m = line.match(new RegExp("\\b" + hero + " (\\d+)"));
      (wins[arm.g] = wins[arm.g] || {})[arm.v] = m ? +m[1] : null;
      res();
    });
  });
}
(async () => {
  const q = arms.slice();
  await Promise.all(Array.from({length: jobs}, async () => { while(q.length) await run(q.shift()); }));
  const games = 16 * seeds;
  const rows = gates.map(g => ({g, off: wins[g].none, on: wins[g][hero]}))
    .map(r => ({...r, d: (r.on == null || r.off == null) ? null : r.on - r.off}))
    .sort((a, b) => (b.d == null ? -1e9 : b.d) - (a.d == null ? -1e9 : a.d));
  console.log(`SEAT SCREEN ${hero} · seeds ${+(process.env.TOURNEY_S0 || 0)}-${+(process.env.TOURNEY_S0 || 0) + seeds - 1} · ~${games} games an arm`);
  rows.forEach(r => console.log(`${r.g.padEnd(16)} ${String(r.off).padStart(4)} -> ${String(r.on).padStart(4)}  ${r.d == null ? "?" : (r.d > 0 ? "+" : "") + r.d}`));
  const bar = Math.ceil(5 * games / 192);
  const lead = rows.filter(r => r.d != null && r.d >= bar).map(r => r.g);
  console.log(lead.length ? `AT THE BAR (+${bar}): ${lead.join(", ")} — confirm on a second sample (TOURNEY_S0=${seeds})`
                          : `none at the bar (+${bar} of ~${games})`);
})();
