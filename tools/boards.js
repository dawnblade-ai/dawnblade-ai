#!/usr/bin/env node
/* ============================================================
   tools/boards.js — M12: THE RECOMMENDED BOARDS, GENERATED. Writes `data/boards.js` (never authored, like data/pool.js).

   The HYPOTHESES live here (CANDIDATES: cut lists per hero, each with the evidence that suggested it — MATCHUPS.md's idle
   line, tools/card-fate.js). The RESULTS never do: `--measure` plays every candidate through tools/board-ab.js (hero vs the
   field, both turn orders, the same seeds on and off) under Steady AND Sharp, and a candidate is recommended only if it beats
   the default board under BOTH pilots, in total and in more seed blocks than it loses. The best such candidate per hero (sum
   of the two deltas) is written, with its numbers; a hero with none gets no entry (the default board is the pick).

     node tools/boards.js --measure [heroes] [--seeds 12] [--jobs 4]   # ~5 min a candidate Steady, ~15 Sharp, on one core
     node tools/boards.js --screen <hero> [--seeds 4] [--jobs 4]       # one copy of each entry cut, Steady: LEADS for CANDIDATES
     node tools/boards.js --from <log>...                              # write from board-ab.js logs already run
     node tools/boards.js --check                                      # the file's DATA_VER is the page's; every cut resolves
   Rerun after every re-pin (DATA_VER moves) and after any pilot change that moves the grids.
   ============================================================ */
const fs = require("fs"), path = require("path"), cp = require("child_process");
const ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "data", "boards.js");

const CANDIDATES = {
  /* MATCHUPS.md: Limpit 84%, Cutty Shark 77%, Barnacle 70% idle — the allies */
  gravy: [[["Limpit, Hop-a-long", null, 2], ["Cutty Shark, Quick Clip", null, 2], ["Barnacle", null, 2]],
          [["Limpit, Hop-a-long", null, 2], ["Cutty Shark, Quick Clip", null, 2]]],
  /* tools/gate-census.js: Duty Bound Blitz's gate opens 19/114 turns; card-fate: Valiant Thrust charged 14/161 */
  boltyn: [[["Duty Bound Blitz", 1, 2], ["Valiant Thrust", null, 2]],
           [["Duty Bound Blitz", 1, 2], ["Duty Bound Blitz", 2, 2], ["Valiant Thrust", null, 2]]],
  /* MATCHUPS.md: Wild Ride 66% idle, Buckwild 55% */
  kayo: [[["Wild Ride", 1, 2], ["Wild Ride", 2, 2]],
         [["Wild Ride", 1, 2], ["Wild Ride", 2, 2], ["Buckwild", 1, 2]]],
  /* --screen azalea (handoff 25): Memorial Ground (2) +12, Spire Sniping (2) +10 of 128; the pair confirmed at 24 seeds */
  azalea: [[["Memorial Ground", 2, 1], ["Spire Sniping", 2, 1]],
           [["Memorial Ground", 2, 1]]],
  /* --screen fai (handoff 26): Fire that Burns Within +18, Wax On (1) +18, Arcane Polarity (1) +14 of 128; Arcane Polarity
     confirmed at seeds 4-15 and 16-27 under both pilots (Steady +42/768, Sharp +33/768); Wax On lost Sharp, pairs < singles */
  fai: [[["Arcane Polarity", 1, 1]],
        [["Fire that Burns Within", null, 1]]],
  /* --screen enigma (handoff 26): Astral Etchings (1) +18, Big Blue Sky +11 of 128; both gained Steady at 24 seeds but LOST
     Sharp at seeds 16-27 (-9, -1), and the pair -14: the printed list stands until a pilot change */
  enigma: [[["Big Blue Sky", null, 1]],
           [["Astral Etchings", 1, 1]]],
  /* --screen briar (handoff 27): Arcane Polarity (1) +11, Cloud Cover (1) +9 of 128; the pair won all four runs (seeds 4-15
     and 16-27 x Steady/Sharp: +19 +17 / +16 +15); Cloud Cover alone +1 Steady at 16-27 */
  briar: [[["Cloud Cover", 1, 1], ["Arcane Polarity", 1, 1]],
          [["Cloud Cover", 1, 1]]],
  /* --screen viserai (handoff 27): Shrill of Skullform (1) +11 (0 at 12 seeds), Mauvrion Skies (3) +8, (1) +7; Mauvrion (1)
     alone lost Sharp (-5), the Mauvrion pair +12/+12 at seeds 4-15 */
  viserai: [[["Mauvrion Skies", 1, 1], ["Mauvrion Skies", 3, 1]]],
  /* --screen boltyn (handoff 27): Duty Bound Blitz (1) +10, Courageous Steelhand (1) +10 of 128; both -19/384 Steady at 12 seeds
     (0/11 blocks). Arakni, bravo, dash, lyath, prism screened flat (best +5): printed */
  /* MATCHUPS.md: Figment of Hope 66% idle, Lay Low 47% */
  prism: [[["Figment of Hope", null, 4]],
          [["Figment of Hope", null, 4], ["Lay Low", null, 2]]],
};

function dataVer(){
  const m = fs.readFileSync(path.join(ROOT, "index.html"), "utf8").match(/window\.DATA_VER = "([^"]+)"/);
  return m ? m[1] : null;
}
/* one board-ab.js log -> [{hero, pilot, cut, delta, n, won, lost}] */
function parseLog(txt){
  const out = [], L = txt.split("\n");
  let screen = null;   /* a --screen log's lines count in `tried` (pilot "screen": never a board on its own) */
  L.forEach((l, i) => {
    const sm = l.match(/^SCREEN (\w+) /); if(sm) screen = sm[1];
    const sl = screen && l.match(/^\s*(-?\d+) of (\d+)\s+blocks (\d+)\/(\d+)\s+(\[.*\])$/);
    if(sl) out.push({hero: screen, pilot: "screen", cut: JSON.parse(sl[5]), delta: +sl[1], n: +sl[2], won: +sl[3], lost: +sl[4]});
    const m = l.match(/^(\w+) (Steady|Sharp) seeds \S+ cut (.*)$/);
    if(!m) return;
    const dl = L.slice(i + 1, i + 5).find(x => x.startsWith("DELTA"));
    const dm = dl && dl.match(/^DELTA \w+ \w+ (-?\d+) of (\d+)\s+\(seed blocks won\/lost\/tied: (\d+)\/(\d+)\/(\d+)\)/);
    if(dm) out.push({hero: m[1], pilot: m[2].toLowerCase(), cut: JSON.parse(m[3]), delta: +dm[1], n: +dm[2], won: +dm[3], lost: +dm[4],
      seeds: (l.match(/ seeds (\S+) /) || [])[1]});
  });
  return out;
}
function pick(rows){
  const by = {};
  /* runs of the same cut on different seed ranges ADD UP (a replication pools with its first run) */
  rows.forEach(r => { const k = r.hero + "|" + JSON.stringify(r.cut), c = (by[k] = by[k] || {hero: r.hero, cut: r.cut}), o = c[r.pilot];
    c[r.pilot] = o ? {...o, delta: o.delta + r.delta, n: o.n + r.n, won: o.won + r.won, lost: o.lost + r.lost} : r;
    if(r.pilot !== "screen" && r.delta <= 0) c.failed = true; });
  const best = {};
  Object.values(by).forEach(c => {
    /* EVERY run must gain (each seed range, each pilot): a replication that loses vetoes the pooled total (handoff 26) */
    const ok = !c.failed && ["steady", "sharp"].every(p => c[p] && c[p].delta > 0 && c[p].won > c[p].lost);
    if(!ok) return;
    const score = c.steady.delta + c.sharp.delta;
    if(!best[c.hero] || score > best[c.hero].score) best[c.hero] = {...c, score};
  });
  return best;
}
function write(best, rows){
  const boards = {}, tried = {};
  (rows || []).forEach(r => { (tried[r.hero] = tried[r.hero] || new Set()).add(JSON.stringify(r.cut)); });
  Object.keys(tried).forEach(k => tried[k] = tried[k].size);
  /* earlier runs on the same DATA_VER keep their count (added to this run's; --fresh starts over) */
  if(!argv.includes("--fresh") && fs.existsSync(OUT)) try { delete require.cache[OUT]; const P = require(OUT);
    if(P.dataVer === dataVer()) Object.keys(P.tried || {}).forEach(k => tried[k] = (tried[k] || 0) + P.tried[k]); } catch(e) {}
  /* a hero this run did not measure keeps its earlier board on the same DATA_VER (--fresh starts over) */
  const seen = new Set((rows || []).map(r => r.hero));
  if(!argv.includes("--fresh") && fs.existsSync(OUT)) try { delete require.cache[OUT]; const P = require(OUT);
    if(P.dataVer === dataVer()) Object.keys(P.boards || {}).forEach(k => { if(!seen.has(k)) boards[k] = P.boards[k]; }); } catch(e) {}
  Object.keys(best).sort().forEach(k => { const c = best[k], s = r => [r.delta, r.n, r.won, r.lost];
    boards[k] = {field: {cut: c.cut, steady: s(c.steady), sharp: s(c.sharp)}}; });
  const body = `/* THE RECOMMENDED BOARDS (M12) — GENERATED by tools/boards.js; never edit by hand, rerun it.
   boards.<hero>.field: the cut that beat the default board against the whole field under BOTH pilots (tools/board-ab.js).
   cut: [name, pitch, copies] (engine/build.js namedCuts). steady / sharp: [wins gained, games, seed blocks won, lost].
   tried.<hero>: how many cut lists were measured for that hero; tried with no board = the printed list beat every one.
   A hero in neither: not measured yet. */
(function(root, rec){
  if(typeof module === "object" && module.exports) module.exports = rec;
  else root.DAWN_BOARDS = rec;
})(typeof window !== "undefined" ? window : this,
${JSON.stringify({v: 1, dataVer: dataVer(), boards, tried}, null, 1)}
);
`;
  fs.writeFileSync(OUT, body);
  console.log("wrote data/boards.js: " + (Object.keys(boards).join(", ") || "no hero beat its default board"));
}
function check(){
  if(!fs.existsSync(OUT)) { console.log("no data/boards.js"); return 0; }
  delete require.cache[OUT];
  const R = require(OUT), dv = dataVer();
  if(R.dataVer !== dv) { console.error(`data/boards.js was measured on ${R.dataVer}; the page is ${dv}: rerun --measure`); return 1; }
  console.log("data/boards.js ok (" + dv + "): " + Object.keys(R.boards).join(", "));
  return 0;
}

const argv = process.argv.slice(2);
const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
if(argv.includes("--check")) process.exit(check());
if(argv.includes("--from")){
  const logs = argv.slice(argv.indexOf("--from") + 1).filter(a => !a.startsWith("--"));
  { const rows = logs.flatMap(f => parseLog(fs.readFileSync(f, "utf8"))); write(pick(rows), rows); }
} else if(argv.includes("--measure")){
  const heroes = (argv[argv.indexOf("--measure") + 1] || "").match(/^[a-z,]+$/) ? argv[argv.indexOf("--measure") + 1].split(",") : Object.keys(CANDIDATES);
  const seeds = opt("--seeds") || "12", jobs = +(opt("--jobs") || 4);
  const runs = [];
  heroes.forEach(h => (CANDIDATES[h] || []).forEach(c => ["", "--sharp"].forEach(p => runs.push([h, JSON.stringify(c), seeds].concat(p ? [p] : [])))));
  let i = 0, live = 0, txt = "";
  const next = () => {
    while(live < jobs && i < runs.length){
      const a = runs[i++]; live++;
      const ch = cp.spawn(process.execPath, [path.join(__dirname, "board-ab.js")].concat(a)); let o = "";
      ch.stdout.on("data", x => o += x);
      ch.on("close", () => { txt += o; process.stderr.write(o.split("\n").filter(l => l.startsWith("DELTA")).join("\n") + "\n"); live--;
        if(i < runs.length) next(); else if(!live){ const rows = parseLog(txt); write(pick(rows), rows); } });
    }
  };
  next();
} else if(argv.includes("--screen")){
  /* THE ONE-COPY SCREEN (handoff 24): every list entry with a copy to spare (the 40-card floor holds), one copy cut, Steady at
     few seeds. The default board plays ONCE; each cut plays only its own side (board-ab.js --part). A screen line is a LEAD,
     never a board: confirm the top few with --measure-style A/Bs (12 seeds, Steady then Sharp) before CANDIDATES. */
  const W = require("./selfplay.js").W, G = require("../engine/game.js"), Bd = require("../engine/build.js");
  const hero = argv[argv.indexOf("--screen") + 1], seeds = opt("--seeds") || "4", jobs = +(opt("--jobs") || 4);
  const d = G.parseDeck(W.DECKS[hero] || "");
  const size = d.deck.reduce((a, e) => a + (e.q || 1), 0);
  if(size <= Bd.DECK_FLOOR) { console.log(`${hero}: ${size} cards, at the floor — nothing to cut`); process.exit(0); }
  const cuts = d.deck.map(e => [[e.name, e.p || null, 1]]);
  const runs = [["off", "[]"]].concat(cuts.map(c => ["on", JSON.stringify(c)]));
  const parts = []; let i = 0, live = 0;
  const done = () => {
    const off = parts.find(p => p.part === "off");
    const rows = parts.filter(p => p.part === "on").map(p => ({cut: p.cut, delta: p.w - off.w, n: p.n,
      won: p.blocks.filter((x, k) => x > off.blocks[k]).length, lost: p.blocks.filter((x, k) => x < off.blocks[k]).length}))
      .sort((a, b) => b.delta - a.delta);
    console.log(`SCREEN ${hero} steady seeds ${seeds}: default ${off.w} / ${off.n} (${size} cards)`);
    rows.forEach(r => console.log(`${String(r.delta).padStart(5)} of ${r.n}  blocks ${r.won}/${r.lost}  ${JSON.stringify(r.cut)}`));
  };
  const next = () => {
    while(live < jobs && i < runs.length){
      const [pt, cut] = runs[i++]; live++;
      const ch = cp.spawn(process.execPath, [path.join(__dirname, "board-ab.js"), hero, cut, seeds, "--part", pt]); let o = "";
      ch.stdout.on("data", x => o += x); ch.stderr.on("data", x => process.stderr.write(x));
      ch.on("close", () => { const m = o.match(/^PART \S+ \S+ (\w+) (\d+) (\d+) (\S+) (.*)$/m);
        if(m) parts.push({part: m[1], w: +m[2], n: +m[3], blocks: m[4].split(",").map(Number), cut: JSON.parse(m[5])});
        else process.stderr.write("no PART line for " + cut + "\n");
        live--; if(i < runs.length) next(); else if(!live) done(); });
    }
  };
  next();
} else console.log("usage: --measure [heroes] | --screen <hero> [--seeds 4] [--jobs 4] | --from <log>... | --check");

module.exports = {parseLog, pick};
