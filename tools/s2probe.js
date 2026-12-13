/* ============================================================
   tools/s2probe.js — S2's FIRST QUESTION: does the mechanism MOVE its feature? (v8.18, S2 round 2)

       node tools/s2probe.js kayo knob:takeUpTo=1          # a DEFAULTS knob on the hero's seat only
       node tools/s2probe.js prism env:SPXRXFIT            # an SPX gate: <GATE>=none against <GATE>=<hero>
       node tools/s2probe.js prism none                    # no arm: the baseline, plus what it held at the end
       node tools/s2probe.js kayo knob:takeUpTo=1 2        # 2 seeds (default 1: ~32 games an arm)

   Round 1's lesson (STRATEGY.md, S2): a policy that does not move its own feature cannot move wins, and an A/B
   costs ~1,500 games. So this asks the cheap question first. One arm is the rule AI as it ships; the other is the
   same seat with ONE change: a `DEFAULTS` knob of engine/sparring.js handed to `act` for the hero's seat only (no
   engine change), or an SPX gate read the CLAUDE.md way (each arm in its own process, since the gates are read at
   load). Both arms play the same games: the hero against every other hero, each seed, both turn orders, through
   strategy.js's `observeGame` (the ONE feature reader). It prints every feature's mean on the hero's seat in each
   arm and the shift in pooled-spread units; |shift| >= 0.2 (a small effect) on the named feature is a MOVER, and
   only a mover earns the A/B (CLAUDE.md "The AI"). Wins are printed but at ~32 games they are noise: never a verdict.
   It asserts nothing and changes no policy.
   ============================================================ */
const {execFileSync} = require("child_process");
const S = require("./selfplay.js");
const ST = require("./strategy.js");
const SP = require("../engine/sparring.js");

function games(hero, seeds, act){
  const rows = [];
  S.W.HEROES.map(h => h.k).filter(k => k !== hero).forEach(foe => {
    for(let s = 1; s <= seeds; s++) for(const first of [0, 1]){
      const seat = 0, o = ST.observeGame(hero, foe, 7919 * s + 101 + first, first, act);
      rows.push(o.rows[seat]);
    }
  });
  return rows;
}
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
const sd = a => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1)); };

function compare(A, B){
  return ST.FEATURES.map(([k, label]) => {
    const a = A.map(r => r[k]).filter(v => v != null && isFinite(v)), b = B.map(r => r[k]).filter(v => v != null && isFinite(v));
    const pooled = Math.sqrt((sd(a) ** 2 + sd(b) ** 2) / 2);
    return {k, label, off: mean(a), on: mean(b), shift: pooled > 1e-9 ? (mean(b) - mean(a)) / pooled : 0};
  });
}
const heldCensus = rows => {
  const n = {};
  rows.forEach(r => (r.held || []).forEach(x => n[x] = (n[x] || 0) + 1));
  return Object.entries(n).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
};

if(require.main === module){
  const [hero, arm = "none", seedsArg, childFlag] = process.argv.slice(2);
  const seeds = +seedsArg || 1;
  if(!hero){ console.error("usage: node tools/s2probe.js <hero> <knob:k=v | env:SPXGATE | none> [seeds]"); process.exit(2); }
  if(childFlag === "--child"){                        /* one env arm, rows on stdout */
    process.stdout.write(JSON.stringify(games(hero, seeds)));
    process.exit(0);
  }
  let off, on;
  if(arm.startsWith("knob:")){
    const [k, v] = arm.slice(5).split("="), o = {[k]: +v};
    off = games(hero, seeds);
    on = games(hero, seeds, (g, s) => SP.act(g, s, g.sides[s].heroKey === hero ? o : undefined));
  } else if(arm.startsWith("env:")){
    const gate = arm.slice(4), run = val => JSON.parse(execFileSync(process.execPath, [__filename, hero, "none", String(seeds), "--child"],
      {env: Object.assign({}, process.env, {[gate]: val}), maxBuffer: 1 << 28}).toString());
    off = run("none"); on = run(hero);
  } else off = on = games(hero, seeds);
  const w = rs => rs.filter(r => r.res === "W").length;
  console.log(`# S2 probe — ${hero}, arm ${arm}, ${off.length} games an arm (${seeds} seed(s), every foe, both orders)`);
  console.log(`wins: off ${w(off)} · on ${w(on)}  (noise at this size: never a verdict)`);
  console.log("feature".padEnd(16) + "off".padStart(8) + "on".padStart(8) + "shift".padStart(8) + "  verdict");
  compare(off, on).forEach(r => console.log(r.label.padEnd(16) + r.off.toFixed(2).padStart(8) + r.on.toFixed(2).padStart(8)
    + ((r.shift >= 0 ? "+" : "") + r.shift.toFixed(2)).padStart(8) + (Math.abs(r.shift) >= 0.2 ? "  MOVES" : "")));
  const hc = heldCensus(on);
  if(hc.length) console.log("held at the end (on arm): " + hc.slice(0, 10).map(([k, n]) => `${k} ×${n}`).join(" · "));
}
module.exports = {games, compare, heldCensus};
