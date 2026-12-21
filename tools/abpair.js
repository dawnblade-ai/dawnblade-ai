#!/usr/bin/env node
/* THE A/B PAIR (R29, v8.92): one seat gate A/B'd on one hero's own seat, both halves at once.
   node tools/abpair.js <hero> <GATE> [seeds=12]
   Four children in parallel: `SPXLA=all tools/tourney.js <hero> '' <seeds>` at TOURNEY_S0 = base and base+seeds,
   each with <GATE>=none (off) and <GATE>=<hero> (on). base = $TOURNEY_S0 (default 0), so `TOURNEY_S0=24` runs 24-47.
   Prints the four WINS counts, the off/on totals and the verdict against the bar: +5 of 384 (scaled to the games run),
   AND neither half negative (LESSONS.md "R20": a bar met by one half alone is unresolved, not a win).
   Run it from a worktree snapshot (CLAUDE.md "The AI"): each child reads the files as they are when it starts. */
const path = require("path"), {spawn} = require("child_process");

/* PURE, so a drill drives it with canned text (never a real run in npm test).
   runs: [{half: 0|1, arm: "off"|"on", out: "<tourney stdout>"}]. */
function winsOf(out, hero){
  const line = (String(out).match(/^WINS:.*$/m) || [""])[0];
  const m = line.match(new RegExp("(?:^WINS:|·)\\s*" + hero + " (\\d+)"));
  return m ? +m[1] : null;
}
function summarize(runs, hero, seeds){
  const w = {off: [null, null], on: [null, null]};
  runs.forEach(r => { w[r.arm][r.half] = winsOf(r.out, hero); });
  const missing = [...w.off, ...w.on].some(v => v == null);
  const games = 2 * 16 * seeds;
  const bar = Math.ceil(5 * games / 384);
  if(missing) return {w, games, bar, off: null, on: null, delta: null, halves: [null, null], verdict: "INCOMPLETE"};
  const off = w.off[0] + w.off[1], on = w.on[0] + w.on[1], delta = on - off;
  const halves = [w.on[0] - w.off[0], w.on[1] - w.off[1]];
  const verdict = delta >= bar && halves.every(d => d >= 0) ? "WIN"
                : delta >= bar ? "UNRESOLVED (one half negative: run the next seeds)"
                : delta > 0 && halves.some(d => d >= bar) ? "UNRESOLVED (one half at the bar: run the next seeds)"
                : "NO WIN";
  return {w, games, bar, off, on, delta, halves, verdict};
}
function report(s, hero, gate, base, seeds){
  const sg = d => (d > 0 ? "+" : "") + d;
  const lines = [`AB PAIR ${hero} ${gate} · seeds ${base}-${base + 2 * seeds - 1} · ${s.games} games an arm`];
  [0, 1].forEach(h => lines.push(`  half ${h + 1} (seeds ${base + h * seeds}-${base + (h + 1) * seeds - 1}): off ${s.w.off[h]} · on ${s.w.on[h]}` +
    (s.halves[h] == null ? "" : `  ${sg(s.halves[h])}`)));
  lines.push(s.off == null ? "  totals: incomplete (a child printed no WINS line for the hero)"
                           : `  totals: off ${s.off} -> on ${s.on}  ${sg(s.delta)} (bar +${s.bar} of ${s.games})`);
  lines.push(`VERDICT: ${s.verdict}`);
  return lines.join("\n");
}
if(require.main !== module){ module.exports = {winsOf, summarize, report}; return; }

const [hero, gate, seedsArg] = process.argv.slice(2);
if(!hero || !/^SPX[A-Z0-9]+$/.test(gate || "")){ console.error("usage: node tools/abpair.js <hero> <SPXGATE> [seeds=12]"); process.exit(2); }
const seeds = +(seedsArg || 12), base = +(process.env.TOURNEY_S0 || 0);
const arms = [];
[0, 1].forEach(half => ["off", "on"].forEach(arm => arms.push({half, arm})));
Promise.all(arms.map(a => new Promise(res => {
  let out = "";
  const env = {...process.env, SPXLA: "all", TOURNEY_S0: String(base + a.half * seeds), [gate]: a.arm === "on" ? hero : "none"};
  const p = spawn(process.execPath, [path.join(__dirname, "tourney.js"), hero, "", String(seeds)], {env});
  p.stdout.on("data", d => out += d); p.stderr.on("data", () => {});
  p.on("close", () => res({...a, out}));
}))).then(runs => {
  const s = summarize(runs, hero, seeds);
  console.log(report(s, hero, gate, base, seeds));
  process.exit(s.verdict === "INCOMPLETE" ? 1 : 0);
});
