/* ============================================================
   tools/strategy.js — S1, THE STRATEGY MINER (v8.06; ALPHA-TIMELINE.md PART 5, "every tip is a tested policy")

       node tools/strategy.js                        # every pairing, 2 seeds, both turn orders (rule AI)
       node tools/strategy.js kayo,fai '' 3          # a slice: these heroes against everyone, 3 seeds
       node tools/strategy.js '' '' 2 --write        # also write STRATEGY.md (GENERATED: rerun, never hand-edit)
       node tools/strategy.js '' '' 2 --json <file>  # the per-game feature rows

   `matchups.js` says WHY a matchup goes one way. This asks a narrower question, per hero: in the games this hero WON,
   what did it do differently from the games it LOST? Each game gives one row of play-style features per seat; for each
   hero and feature the miner compares the hero's winning games with its losing games and ranks the gaps by effect size
   (Cohen's d, the difference in means over the pooled standard deviation). A big gap is a CANDIDATE heuristic, never a
   tip: winning games are longer-lived and shaped by the foe's draw, so a feature can follow from winning rather than
   cause it. S2 turns the strongest candidates into SPX policies and A/Bs them (both seats, several seeds); only a policy
   that wins its A/B is taught (the CEO's link). This tool changes no policy and asserts nothing.

   It drives `selfplay.play` — the ONE drive loop — through its `observe` hook, and reads only state and judge readers
   (`linkNow`), like matchups.js. THE FEATURES, EXACTLY (a seat's own turns = its turns as turn player):
   - dmg/turn        life the foe lost on transitions in this seat's own turns, per own turn.
   - attacks/turn    combat-chain links this seat opened (a new `pend.card` on its turn), per own turn: the go-again chain.
   - long chains     the share of own turns with 3 or more links.
   - block share     of the foe's links that closed with power > 0, the share this seat put at least one card in front of.
   - cards/block     defending cards (hand, equipment, defense reactions) per link it blocked.
   - took/link       life lost per foe link that closed (the hit it chose to take, after its wall).
   - arsenal plays   cards played from the arsenal, per own turn.
   - arsenal set     the share of own turns that ended with a card in the arsenal.
   - blue pitch      of the cards this seat pitched, the share that were blue (pitch 3): the pitch order.
   - reactions/g     attack reactions, defense reactions and instants played, per game.
   - reactions held  the same kinds still in hand or arsenal when the game ended.
   - life at flip    this seat's life at the LAST change of the life lead (end of a turn), i.e. where the race flipped
                     for good; a game whose lead never changed reads its start life.
   - lead turn       the turn (in own turns) the last lead change happened, the race's tipping point.
   ============================================================ */
const S = require("./selfplay.js");
const PR = require("../engine/parser.js");
const {W, J} = S;

const FEATURES = [
  ["dmgTurn", "dmg/turn", "damage dealt per own turn"],
  ["atkTurn", "attacks/turn", "attacks (chain links) per own turn"],
  ["longChain", "long chains", "share of own turns with 3+ attacks"],
  ["blockShare", "block share", "share of the foe's attacks it blocked"],
  ["perBlock", "cards/block", "cards committed per attack it blocked"],
  ["tookLink", "took/link", "life lost per foe attack"],
  ["arsPlay", "arsenal plays", "arsenal plays per own turn"],
  ["arsSet", "arsenal set", "share of own turns ending with an arsenal card"],
  ["bluePitch", "blue pitch", "share of pitched cards that were blue"],
  ["rxPlayed", "reactions/g", "reactions and instants played per game"],
  ["rxHeld", "reactions held", "reactions and instants still held at the end"],
  ["flipLife", "life at flip", "own life at the last change of the life lead"],
  ["flipTurn", "lead turn", "own turn of the last change of the life lead"],
];

const isRx = c => !!c && (PR.isAR(c) || PR.isDR(c) || PR.isInstantT(c));
const heldOf = sd => [...(sd.hand || []), ...(sd.arsenal ? [sd.arsenal] : [])].filter(Boolean);
const cardIn = (sd, uid) => heldOf(sd).find(c => c.uid === uid) || null;
const tp = g => g.turnPlayer != null ? g.turnPlayer : g.actor;

/* ---------- one game: a feature row per seat ---------- */

function observeGame(k0, k1, seed, first, act){
  const g = S.match(k0, k1, seed, first);
  const st = [0, 1].map(() => ({turns: 0, dmg: 0, links: 0, long: 0, foeLinks: 0, blocked: 0, blockCards: 0, took: 0,
    arsPlay: 0, arsSet: 0, pitched: 0, blue: 0, rx: 0}));
  let linksThisTurn = 0, lead = Math.sign(g.sides[0].hp - g.sides[1].hp), flip = {hp: [g.sides[0].hp, g.sides[1].hp], turn: [0, 0]};
  const endTurn = (b, seat) => {
    const s = st[seat]; s.turns++; if(linksThisTurn >= 3) s.long++; linksThisTurn = 0;
    if(b.sides[seat].arsenal) s.arsSet++;
  };
  const observe = (b, a, act, seat) => {
    const t = tp(b);
    /* damage on the turn player's watch */
    const foe = 1 - t, d = (b.sides[foe].hp || 0) - (a.sides[foe].hp || 0);
    if(d > 0) st[t].dmg += d;
    /* a new link opened by the turn player */
    const bu = b.pend && b.pend.card ? b.pend.card.uid : null, au = a.pend && a.pend.card ? a.pend.card.uid : null;
    if(au != null && au !== bu && tp(a) === t){ st[t].links++; linksThisTurn++; }
    /* a link's close: did the defender block, and what did it take */
    if(b.step === "reaction" && a.step !== "reaction" && b.pend && b.pend.card){
      const ln = J.linkNow(b), def = 1 - t, sd = b.sides[def];
      if(ln && ln.power > 0){
        const n = (sd.blockH || []).length + (sd.blockG || []).length + (sd.blockRx || []).length;
        st[def].foeLinks++; if(n > 0){ st[def].blocked++; st[def].blockCards += n; }
        st[def].took += Math.max(0, (sd.hp || 0) - (a.sides[def].hp || 0));
      }
    }
    /* pitches: cards new to the pitch zone */
    [0, 1].forEach(s => {
      const had = new Set((b.sides[s].pitch || []).map(c => c && c.uid));
      (a.sides[s].pitch || []).forEach(c => { if(c && !had.has(c.uid)){ st[s].pitched++; if(+c.pitch === 3) st[s].blue++; } });
    });
    if(act.t === "play"){
      const c = cardIn(b.sides[seat], act.uid);
      if(act.from === "arsenal") st[seat].arsPlay++;
      if(isRx(c)) st[seat].rx++;
    }
    /* a turn ends: the turn player changed (or the turn counter moved) */
    if(a.turn !== b.turn || tp(a) !== t){
      endTurn(a, t);                                  /* the AFTER state: setting the arsenal is the move that ends the turn */
      const l = Math.sign(a.sides[0].hp - a.sides[1].hp);
      if(l !== lead){ lead = l; flip = {hp: [a.sides[0].hp, a.sides[1].hp], turn: [st[0].turns, st[1].turns]}; }
    }
  };
  const r = S.play(g, 4000, {observe, act});            /* `act`: a caller's seat policy (tools/s2probe.js); default the rule AI */
  const n = r.game, w = n.over ? n.over.winner : null;
  if(!n.over) [0, 1].forEach(s => s === tp(n) && endTurn(n, s));
  const rows = [0, 1].map(s => {
    const x = st[s], tn = Math.max(1, x.turns);
    return {hero: [k0, k1][s], foe: [k0, k1][1 - s], seed, first, seat: s,
      res: w === s ? "W" : (w == null ? "D" : "L"),
      dmgTurn: x.dmg / tn, atkTurn: x.links / tn, longChain: x.long / tn,
      blockShare: x.foeLinks ? x.blocked / x.foeLinks : null, perBlock: x.blocked ? x.blockCards / x.blocked : null,
      tookLink: x.foeLinks ? x.took / x.foeLinks : null,
      arsPlay: x.arsPlay / tn, arsSet: x.arsSet / tn, bluePitch: x.pitched ? x.blue / x.pitched : null,
      rxPlayed: x.rx, rxHeld: heldOf(n.sides[s]).filter(isRx).length,
      flipLife: flip.hp[s], flipTurn: flip.turn[s], held: heldOf(n.sides[s]).filter(isRx).map(c => c.name)};
  });
  return {rows, refusals: r.errs.length, viols: r.viols.length, stall: r.verdict === "STALL"};
}

/* ---------- the statistics (pure; a drill may hand it synthetic rows) ---------- */

const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const sd = a => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) * (y - m), 0) / Math.max(1, a.length - 1)); };
/* Cohen's d of winners over losers: null when either side has under `min` games or there is no spread */
function effect(win, loss, min){
  win = win.filter(v => v != null && isFinite(v)); loss = loss.filter(v => v != null && isFinite(v));
  if(win.length < (min || 3) || loss.length < (min || 3)) return null;
  const pooled = Math.sqrt(((win.length - 1) * sd(win) ** 2 + (loss.length - 1) * sd(loss) ** 2) / (win.length + loss.length - 2));
  if(!(pooled > 1e-9)) return null;
  return {d: (mean(win) - mean(loss)) / pooled, w: mean(win), l: mean(loss), nw: win.length, nl: loss.length};
}
/* per hero (pooled over its matchups), every feature's effect, ranked by |d| */
function mine(rows, min){
  const by = {};
  rows.forEach(r => (by[r.hero] || (by[r.hero] = [])).push(r));
  const out = {};
  Object.entries(by).forEach(([h, rs]) => {
    const W_ = rs.filter(r => r.res === "W"), L_ = rs.filter(r => r.res === "L");
    const cands = FEATURES.map(([k, label, says]) => {
      const e = effect(W_.map(r => r[k]), L_.map(r => r[k]), min);
      return e && {k, label, says, ...e};
    }).filter(Boolean).sort((x, y) => Math.abs(y.d) - Math.abs(x.d) || x.k.localeCompare(y.k));
    out[h] = {games: rs.length, wins: W_.length, losses: L_.length, cands};
  });
  return out;
}
/* per matchup cell (hero vs foe), the single largest gap, when the cell has both wins and losses */
function cellTops(rows, min){
  const by = {};
  rows.forEach(r => (by[r.hero + "|" + r.foe] || (by[r.hero + "|" + r.foe] = [])).push(r));
  return Object.entries(by).map(([key, rs]) => {
    const [hero, foe] = key.split("|"), m = mine(rs, min || 2)[hero];
    return m && m.cands[0] ? {hero, foe, games: rs.length, wins: m.wins, top: m.cands[0]} : null;
  }).filter(Boolean).sort((x, y) => Math.abs(y.top.d) - Math.abs(x.top.d) || (x.hero + x.foe).localeCompare(y.hero + y.foe));
}

/* ---------- the grid ---------- */

function runGrid(A, B, seeds, onGame){
  const rows = [], faults = {refusals: 0, viols: 0, stalls: 0, games: 0}, done = new Set();
  A.forEach(a => B.forEach(b => {
    if(a === b) return;                               /* a mirror cannot tell a hero's wins from its losses */
    const key = [a, b].sort().join("|");
    if(done.has(key)) return; done.add(key);
    const [x, y] = key.split("|");
    for(let s = 1; s <= seeds; s++) for(const first of [0, 1]){
      const o = observeGame(x, y, 7919 * s + first, first);
      rows.push(...o.rows);
      faults.games++; faults.refusals += o.refusals; faults.viols += o.viols; if(o.stall) faults.stalls++;
      if(onGame) onGame(faults.games);
    }
  }));
  return {rows, faults};
}

/* ---------- the report ---------- */

/* THE S2 LEDGER: every candidate S2 turned into a policy, and what the A/B said. DATA, written by the
   thread that measured it (the report prints it; a rerun keeps it). verdict: "VALIDATED" (shipped, with
   its CALL_WHY key), "seat win" (won the A/B on the hero's own seat, not shipped: the ladder decides; `ref` is the
   command that reproduces it) or "tried" (not shipped; `ref` names the commit or probe that holds the code). */
const S2 = [
  {round: 1, hero: "azalea", feature: "arsenal plays", gate: "SPXARSKEEP", ver: "8.14",
   policy: "on her own turn, with the arsenal ending empty, a payment passes over the attack the arsenal step would store",
   result: "Azalea's seat, 48 seeds, 768 games each arm: 445 -> 446 wins (noise); arsenal steps 94 -> 103 of ~200 turns",
   verdict: "tried", ref: "bdb6e27 (branch claude/upbeat-faraday-jlkbt6)"},
  {round: 1, hero: "azalea", feature: "arsenal plays", gate: "SPXLOADFIRST", ver: "8.14",
   policy: "an empty arsenal is loaded first by a piece that loads it from the hand and gives the point back (Death Dealer)",
   result: "Azalea's seat, 48 seeds, 768 games each arm: 445 -> 437 wins (noise); Death Dealer loads 51 -> 83 of 84 chances, arsenal plays per turn unmoved (0.97)",
   verdict: "tried", ref: "bdb6e27 (branch claude/upbeat-faraday-jlkbt6)"},
  /* ROUND 2 (v8.17, handoff 91): the probe first (`tools/s2probe.js`, 64 games an arm: does the mechanism MOVE its
     feature?), and the A/B (768 games an arm, the hero's seat only) only for a mover. A knob is a `DEFAULTS` value of
     engine/sparring.js handed to the hero's seat alone; nothing here is shipped policy. */
  {round: 2, hero: "prism", feature: "reactions held", gate: "SPXRXPUMP", ver: "8.17",
   policy: "probe: the reaction gates off against on, Prism's seat (SPXPUMPSHORT and SPXRXPLAN the same)",
   result: "probe, 64 games an arm: reactions held 0.36 -> 0.36 under every gate (no mover); what she holds at the end is Angelic Wrath (needs a Herald attack), Lay Low and Figment of Hope: no policy lever",
   verdict: "tried", ref: "probe only: node tools/s2probe.js prism env:SPXRXPUMP 2"},
  {round: 2, hero: "lyath", feature: "took/link", gate: "knob takeUpTo=1", ver: "8.17",
   policy: "Lyath blocks any hit over 1 (the AI takes up to 3)",
   result: "probe, 64 games an arm: took/link 1.19 -> 0.94 (moves), but wins 23 -> 8 and attacks/turn 0.85 -> 0.69: his hand is his offence; no A/B. handBlockers=3 does not move took/link (-0.13)",
   verdict: "tried", ref: "probe only: node tools/s2probe.js lyath knob:takeUpTo=1 2"},
  {round: 2, hero: "kayo", feature: "took/link", gate: "knob takeUpTo=2", ver: "8.17",
   policy: "Kayo blocks any hit over 2 (the AI takes up to 3)",
   result: "probe: took/link 1.27 -> 0.89 at takeUpTo=1 (moves); A/B, Kayo's seat, 24 seeds, 768 games an arm: 579 -> 613 wins (takeUpTo=1: 608); took/link 1.24 -> 0.95, block share 90% -> 94%. handBlockers=3 does not move it",
   verdict: "seat win", ref: "node tools/s2probe.js kayo knob:takeUpTo=2 24"},
  {round: 2, hero: "seven seats", feature: "took/link", gate: "SPXTAKE2", ver: "8.18",
   policy: "take a hit of 2 or less to the face, block anything bigger (takeUpTo 3 -> 2), on Iyslander, Bravo, Enigma, Kayo, Dorinthea, Blaze and Viserai; CALL_WHY blockTight",
   result: "each hero's own seat, seeds 0-23, 384 games a seat, SPXTAKE2=none vs the hero: Iyslander 163 -> 197, Bravo 190 -> 215, Enigma 211 -> 235, Kayo 272 -> 293, Dorinthea 217 -> 237, Blaze 117 -> 135, Viserai 166 -> 182 (both halves gained); left out on seeds 0-11: Lyath -17, Azalea -11, Dash -8",
   verdict: "VALIDATED"},
  {round: 2, hero: "dash", feature: "blue pitch", gate: "knob maxPitch=3", ver: "8.17",
   policy: "Dash may pitch three cards for one play (the AI pitches at most 2); the AI already pitches the highest pitch first",
   result: "probe: blue pitch 48% -> 57% (moves; maxPitch=1 moves it down and loses 35 -> 22 of 64); A/B, Dash's seat, 24 seeds, 768 games an arm: 387 -> 470 wins; attacks/turn 1.75 -> 2.13, block share 87% -> 67%",
   verdict: "seat win", ref: "node tools/s2probe.js dash knob:maxPitch=3 24"},
  {round: 2, hero: "dash", feature: "blue pitch", gate: "SPXPITCH3", ver: "8.18",
   policy: "pitch up to 3 cards for one play (maxPitch 2 -> 3), on Dash's seat only",
   result: "Dash's seat, seeds 0-23, 384 games, SPXPITCH3=none vs dash: 187 -> 232 (both halves gained); every other seat lost or held on seeds 0-11 (Kayo -37, Bravo -20, Prism -18 of 192)",
   verdict: "VALIDATED"},
];

const name = k => (W.HEROES.find(h => h.k === k) || {}).n || k;
const fmt = (k, v) => v == null ? "—" : (/Share|Chain|Set|bluePitch/.test(k) ? Math.round(100 * v) + "%" : v.toFixed(2));
const size = d => Math.abs(d) >= 0.8 ? "large" : Math.abs(d) >= 0.5 ? "medium" : Math.abs(d) >= 0.2 ? "small" : "none";

function report(res, meta){
  const L = [], heroes = mine(res.rows, 3), cells = cellTops(res.rows, 2);
  L.push("# STRATEGY — S1, the strategy miner (GENERATED by `node tools/strategy.js " + meta.args + "`; rerun, never hand-edit)");
  L.push("");
  L.push(`v${meta.ver} · ${res.faults.games} games · ${meta.seeds} seed(s) per pairing per turn order · mirrors skipped · pilot: the rule AI (Steady) in both seats.`);
  L.push(`Health: refusals ${res.faults.refusals} · invariant violations ${res.faults.viols} · stalls ${res.faults.stalls}.`);
  L.push("");
  L.push("**What this is.** For each hero, its WON games beside its LOST games, feature by feature, ranked by effect size");
  L.push("(Cohen's d: the gap in means over the pooled spread; |d| ≥ 0.8 large, ≥ 0.5 medium, ≥ 0.2 small). Every row is a");
  L.push("**CANDIDATE**, not a tip: a winning game is shaped by the foe's draw too, and some features follow from winning");
  L.push("(a seat that is ahead blocks less). S2 makes the strongest candidates SPX policies and A/Bs them; only a policy that");
  L.push("wins is taught (ALPHA-TIMELINE.md PART 5, \"every tip is a tested policy\"). The features are defined in the tool's header.");
  L.push("");
  L.push("## The strongest candidates, all heroes");
  L.push("");
  L.push("| hero | feature | in wins | in losses | d | size | games (W/L) |");
  L.push("|---|---|---|---|---|---|---|");
  const all = [];
  Object.entries(heroes).forEach(([h, m]) => m.cands.forEach(c => all.push({h, m, c})));
  all.filter(x => x.c.k !== "dmgTurn").sort((x, y) => Math.abs(y.c.d) - Math.abs(x.c.d) || x.h.localeCompare(y.h)).slice(0, 25)
    .forEach(({h, m, c}) => L.push(`| ${name(h)} | ${c.label} | ${fmt(c.k, c.w)} | ${fmt(c.k, c.l)} | ${c.d >= 0 ? "+" : ""}${c.d.toFixed(2)} | ${size(c.d)} | ${m.wins}/${m.losses} |`));
  L.push("");
  L.push("(dmg/turn is left out of this table: dealing more damage IS winning. It stays in each hero's table as the yardstick.)");
  L.push("");
  L.push("## S2 — the candidates turned into policies");
  L.push("");
  L.push("Round 1 A/B'd on the hero's own seat (the gate off against it on). From round 2, `tools/s2probe.js` first asks whether");
  L.push("the mechanism MOVES its feature (64 games an arm), and only a mover is A/B'd. Only VALIDATED rows ship and are taught;");
  L.push("a \"seat win\" won its hero's seat and waits for the full ladder.");
  L.push("");
  L.push("| round | hero | feature | gate | the policy | result | verdict |");
  L.push("|---|---|---|---|---|---|---|");
  S2.forEach(r => L.push(`| ${r.round} | ${name(r.hero)} | ${r.feature} | ${r.gate} | ${r.policy} | ${r.result} (v${r.ver}) | ${r.verdict}${r.ref ? " — code: " + r.ref : ""} |`));
  L.push("");
  L.push("## Per hero");
  Object.keys(heroes).sort((x, y) => name(x).localeCompare(name(y))).forEach(h => {
    const m = heroes[h];
    L.push("");
    L.push(`### ${name(h)} — ${m.games} games, ${m.wins} won, ${m.losses} lost`);
    if(!m.cands.length){ L.push(""); L.push("Too few wins or losses to compare (needs 3 of each)."); return; }
    L.push("");
    L.push("| feature | in wins | in losses | d | size | what it measures |");
    L.push("|---|---|---|---|---|---|");
    m.cands.forEach(c => L.push(`| ${c.label} | ${fmt(c.k, c.w)} | ${fmt(c.k, c.l)} | ${c.d >= 0 ? "+" : ""}${c.d.toFixed(2)} | ${size(c.d)} | ${c.says} |`));
  });
  L.push("");
  L.push("## Per matchup: the single largest gap");
  L.push("");
  L.push("A cell holds few games (2 a seed); read these as places to look, not findings.");
  L.push("");
  L.push("| hero | vs | games (W) | feature | in wins | in losses | d |");
  L.push("|---|---|---|---|---|---|---|");
  cells.slice(0, 40).forEach(x => L.push(`| ${name(x.hero)} | ${name(x.foe)} | ${x.games} (${x.wins}) | ${x.top.label} | ${fmt(x.top.k, x.top.w)} | ${fmt(x.top.k, x.top.l)} | ${x.top.d >= 0 ? "+" : ""}${x.top.d.toFixed(2)} |`));
  return L.join("\n");
}

module.exports = {FEATURES, observeGame, effect, mine, cellTops, runGrid, report, S2};
if(require.main !== module) return;

const argv = process.argv.slice(2), flags = new Set(argv.filter(x => x.startsWith("--")));
const pos = argv.filter((x, i) => !x.startsWith("--") && !(i > 0 && argv[i - 1] === "--json"));
const keys = W.HEROES.map(h => h.k);
const list = a => (a && a.trim()) ? a.split(",").map(x => x.trim()).filter(Boolean) : keys;
const A = list(pos[0]), Bk = list(pos[1]), seeds = +(pos[2] || 2);
[...A, ...Bk].forEach(k => { if(!keys.includes(k)){ console.error("unknown hero " + k + " (one of " + keys.join(",") + ")"); process.exit(2); } });
const t0 = Date.now();
const res = runGrid(A, Bk, seeds, n => { if(n % 50 === 0) process.stderr.write(`  ${n} games, ${Math.round((Date.now() - t0) / 1000)} s\n`); });
const fs = require("fs"), path = require("path");
const ver = (fs.readFileSync(path.join(__dirname, "..", "data", "site.js"), "utf8").match(/APP_VER = "([^"]+)"/) || [])[1];
const out = report(res, {ver, seeds, args: [pos[0] ? `'${pos[0]}'` : "''", pos[1] ? `'${pos[1]}'` : "''", seeds].join(" ") + (flags.has("--write") ? " --write" : "")});
console.log(out);
if(flags.has("--write")) fs.writeFileSync(path.join(__dirname, "..", "STRATEGY.md"), out + "\n");
const ji = argv.indexOf("--json"); if(ji >= 0 && argv[ji + 1]) fs.writeFileSync(argv[ji + 1], JSON.stringify(res.rows));
console.error(`done: ${res.faults.games} games in ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(res.faults.refusals || res.faults.viols || res.faults.stalls ? 1 : 0);
