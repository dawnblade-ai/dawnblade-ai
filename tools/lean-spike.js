/* tools/lean-spike.js — M13 S1, THE LEAN SPIKE (SERVER-LEAN.md "commit, play, reveal, audit").

   Measure before building. Under the lean protocol each seat runs judge.reduce on
   its OWN state: its own side whole (it shuffled its own deck with its own seed),
   the FOE's hidden cards (hand, face-down arsenal, deck, face-down gear, the pitch
   ORDER) as opaque placeholders (engine/view.js `view` does the masking), and
   shared randomness from a joint seed (the real rng stands in for it). A foe
   card's identity arrives only when an action names it (played, pitched, blocked).

   Self-play (rule policy, both seats). At every step, for EACH seat:
     lean(before) + the reveals the action names  --reduce-->  compare to lean(after)
   Every foe placeholder in the lean state is a tracing Proxy: a READ of any field
   but its uid (a copy by spread is not a read) is charged to the first engine/
   frame on the stack. Then per step and seat:
     OK      no difference, no read
     READ    the reducer read a hidden card, the result still matched
     DIVERGE the result differs from lean(after): the reads (if any) are the cause;
             with no read, the differing paths are (a value the seat cannot compute)
     REFUSED judge.legal or reduce refused / threw on the lean state
   Placeholder uids are positional, so both sides are compared with every
   placeholder levelled to one token: moving a hidden card is not a divergence.

   OUTPUT: per hero the FIRST divergence (game, turn, action, cause), then the
   RANKED reducer paths (engine frame + field read), the list S2 fixes.
   A measuring instrument, not a drill.
       node tools/lean-spike.js [games=30] [seed=lean] [--ex] [--all] [--lean] [--review] [--norv] [--own]   (LEANDBG=1 prints the first divergence's paths;
       LEANDBG=<path text> the first whose paths contain it, LEANDBGN=<n> of them) */
const S  = require("./selfplay.js");
const V  = require("../engine/view.js");
const Wr = require("../engine/wire.js");
const {J, SP, W} = S;

const N = +(process.argv[2] || 30), SEED = process.argv[3] || "lean", EX = process.argv.includes("--ex"), ALL = process.argv.includes("--all"), LEANF = process.argv.includes("--lean"), REVIEW = process.argv.includes("--review"), NORV = process.argv.includes("--norv"), OWN = process.argv.includes("--own");
const RT = {steps: 0, actor: 0, foe: 0, both: 0, mism: 0};   /* --own: who had to send reveals (the round trips) */
const SKIP = new Set(["log", "feed", "inspect", "boostOn", "_unmapped", "img", "dbImg", "prs", "still", "viewSeat", "unseen", "unseenGear", "_unordered"]);
const heroes = W.HEROES.filter(h => W.DECKS[h.k]).map(h => h.k);
Error.stackTraceLimit = 40;

/* ---- the tracer ---- */
let TRACE = null;                                  /* a Map(frame -> count) while a lean reduce runs */
const FREE = new Set(["uid", "hidden", "_faceUp", "then", "toJSON", "constructor", "_faceDown", "_kt", "_kb", "_kh", "_frozenBy"]);   /* `_frozenBy`: public, the placeholder keeps it (S2a) */
const engineFrame = () => {
  const fr = new Error().stack.split("\n").slice(3);
  if(fr.some(l => /JSON\.stringify/.test(l))) return null;
  if(fr.some(l => /engine\/view\.js/.test(l))) return null;   /* S2g: the seat re-masking its own copy (reView) reads only what it holds */
  let leaf = null;
  for(const l of fr){ const m = /at (?:(\S+) \()?.*\/engine\/([a-z0-9]+\.js):(\d+)/.exec(l); if(!m) continue;
    const f = `${m[2]}:${m[3]} ${(m[1] || "(anon)").replace(/^Object\./, "")}`;
    if(/^(judge|effects|prompts|priority)\.js/.test(m[2])) return leaf ? f + " < " + leaf.split(" ")[1] : f;
    leaf = leaf || f; }
  return leaf;
};
function tracer(card){
  let gopd = null;
  return new Proxy(card, {
    getOwnPropertyDescriptor(t, k){ gopd = k; return Reflect.getOwnPropertyDescriptor(t, k); },
    get(t, k, r){
      if(gopd === k){ gopd = null; return Reflect.get(t, k, r); }   /* a copy ({...c}, Object.assign), not a read */
      gopd = null;
      if(TRACE && typeof k === "string" && !FREE.has(k)){ const f = engineFrame(); if(f){ const [at, leaf] = f.split(" < "), m = /^(\S+):(\d+) (\S+)/.exec(at), key = m[1] + " " + m[3];
        if(!TRACE.has(key)) TRACE.set(key, new Set()); TRACE.get(key).add(":" + m[2] + (leaf ? " " + leaf : "") + "." + k); } }
      return Reflect.get(t, k, r);
    }
  });
}
/* wrap every placeholder, copying only the containers on the way to one */
function wrap(v, d){
  if(v == null || typeof v !== "object" || d > 8) return v;
  if(V.isPh(v)) return tracer(v);
  if(Array.isArray(v)){ let ch = false; const o = v.map(x => { const y = wrap(x, d + 1); if(y !== x) ch = true; return y; }); return ch ? o : v; }
  let o = null;
  for(const k of Object.keys(v)){ if(SKIP.has(k) && k !== "unseen") continue; const x = v[k], y = wrap(x, d + 1); if(y !== x){ o = o || {...v}; o[k] = y; } }
  return o || v;
}
/* a placeholder's positional uid is not information: level it */
function level(v, d){
  if(v == null || typeof v !== "object" || d > 12) return v;
  if(V.isPh(v)) return (v._faceDown ? "?FD" : "?") + (v._frozenBy != null ? "F" + v._frozenBy : "");
  if(Array.isArray(v)) return v.map(x => level(x, d + 1));
  const o = {}; for(const k of Object.keys(v)) if(!SKIP.has(k)) o[k] = level(v[k], d + 1); return o;
}
/* the lean state of seat s: its own side whole, the foe's hidden cards opaque, the joint rng */
function lean(g, s){
  const v = V.view(g, s), sides = v.sides.slice();
  sides[s] = g.sides[s];
  return {...v, sides, rng: g.rng};
}

const scalars = (v, out) => { if(Array.isArray(v)) v.forEach(x => scalars(x, out));
  else if(v && typeof v === "object") Object.keys(v).forEach(k => { if(k !== "slot") scalars(v[k], out); });   /* S2f: a slot is an index, never a uid */
  else if(v != null) out.push(String(v)); return out; };
const canonPath = (p, v) => p.replace(/^\//, "").replace(/\/#length.*/, "").replace(/^sides\/(\d)\/([a-zA-Z]+).*/, (m, o, z) =>
  "sides/" + (+o === v ? "SELF" : "FOE") + "/" + z).replace(/^(prompt|promptQ|pending|pend|chain|stack|revealed|lastRoll)\b.*/, "$1");

const T = {games: 0, steps: 0, ok: 0, read: 0, div: 0, ref: 0, frames: {}, readOnly: {}, paths: {}, refusals: {}, first: {}, ex: {}};
const bump = (o, k, n, ex) => { o[k] = (o[k] || 0) + (n || 1); if(ex && (!T.ex[k] || T.ex[k].length < 3)) (T.ex[k] = T.ex[k] || []).push(ex); };
let dbg = !!process.env.LEANDBG;
/* LEANDBG=<text> prints the first divergences whose canon paths contain <text> (LEANDBGN of them, default 1) */
const DBGPAT = process.env.LEANDBG && process.env.LEANDBG !== "1" ? process.env.LEANDBG : "";
let dbgLeft = +(process.env.LEANDBGN || 1);

let gi = 0;
const per = Math.max(1, Math.floor(heroes.length * (heroes.length - 1) / N));
outer: for(let i = 0; i < heroes.length; i++) for(let j = 0; j < heroes.length; j++){
  if(i === j) continue;
  if(gi++ % per !== 0) continue;
  if(T.games >= N) break outer;
  let g = S.match(heroes[i], heroes[j], SEED + gi, gi % 2); T.games++;
  if(LEANF) g = {...g, lean: true};   /* S2b: the lean rules (the play window always opens; each seat sends its own pass) */
  for(let k = 0; k < 3000 && !g.over; k++){
    let moved = false;
    for(const s of [0, 1]){
      const a0 = J.seal(g, SP.act(g, s, {search: false}), s);   /* S2c part 2: the owner seals its confirm */
      let a = NORV ? a0 : J.reveals(g, a0, s);   /* S2e: the cards the step turns public ride it (--norv: without) */
      if(!a) continue;
      if(OWN && !NORV && a0){
        /* S2e part 2 (--own): each owner stamps its own cards from its LEAN state: the actor when it sends, the other
           seat in answer (the round trip) -- the actor's part already on the action it steps */
        const b0 = {...a0}; delete b0.rv;
        const ra = J.ownReveals({...lean(g, s), lean: true}, b0, s);
        const a1 = ra.length ? {...b0, rv: ra} : b0;
        const rb = J.ownReveals({...lean(g, 1 - s), lean: true}, a1, s);
        const own = ra.concat(rb), full = a.rv || [];
        RT.steps++; if(ra.length) RT.actor++; if(rb.length) RT.foe++; if(ra.length && rb.length) RT.both++;
        const key = x => x.map(r => r.owner + r.zone + r.i + ":" + r.card.uid).sort().join(",");
        if(key(own) !== key(full)){ RT.mism++; if(RT.mism <= 3) console.log("RV MISMATCH", g.sides[s].heroKey, "actor", s, g.prompt && g.prompt.tag, g.prompt && (g.prompt.title||g.prompt.src||"").toString().slice(0,60), a0.t, "own", key(own), "full", key(full)); }
        a = own.length ? {...b0, rv: own} : b0;
      }
      const out = J.reduce(g, a, s);
      if(out.error) continue;
      const n = out.state; T.steps++; moved = true;
      for(const v of [0, 1]){
        const me = g.sides[v].heroKey, tag = `g${T.games} t${g.turn} ${v === s ? "own" : "foe"} ${a.t}`;
        const hid = V.hiddenUids(g, v);
        let vg = lean(g, v);
        for(const x of new Set(scalars(a, []))) if(hid.has(x)){ const r = hid.get(x); if(r.owner !== v) vg = V.reveal(vg, r); }
        vg = wrap(vg, 0);
        TRACE = new Map(); let x;
        try { x = J.reduce(vg, a, s); } catch(e){ x = {error: "THROW " + String(e.message).slice(0, 60)}; }
        const reads = TRACE; TRACE = null;
        if(x.error && process.env.LEANDBGREF && !globalThis.__r){ globalThis.__r = 1; console.log("REF", x.error, JSON.stringify(a).slice(0,200), JSON.stringify(vg.pending && {uids: vg.pending.uids, seat: vg.pending.seat}), vg.lean, vg.viewSeat); }
        if(x.error){ T.ref++; const why = /cannot raise it|cannot pay|afford/.test(x.error) ? "affordability before the pitch (P13: the cost reads the hidden hand)" : x.error.replace(/\d+/g, "N").slice(0, 80); bump(T.refusals, (v === s ? "ACTOR " : "OBSERVER ") + why, 1, `${me} ${tag}`);
          if(!T.first[me]) T.first[me] = `${tag}: REFUSED ${why}`; continue; }
        /* --review (S2f): the lean client re-views its state after each step (view.js forgets what the seat no longer
           knows: a known hand card set face down, a known top shuffled away); its own side stays whole */
        if(REVIEW && !LEANF) x = {...x, state: V.reView(x.state, v)};   /* with --lean, judge.reduce re-views itself (S2g) */
        const d = Wr.diffPaths(level(x.state, 0), level(lean(n, v), 0), 12, SKIP);
        if(!d.length){ if(reads.size){ T.read++; for(const f of reads.keys()) bump(T.readOnly, f, 1); } else T.ok++; continue; }
        T.div++;
        const pats = [...new Set(d.map(p => canonPath(p, v)))].sort().join(" + ");
        if(reads.size) for(const [f, ks] of reads) bump(T.frames, f, 1, `${me} ${tag} [${[...ks].join(" ")}] -> ${pats}`);
        else bump(T.paths, pats, 1, `${me} ${tag}`);
        if(!T.first[me]) T.first[me] = `${tag}: ${reads.size ? [...reads.keys()].slice(0, 2).join("; ") : "no read"} -> ${pats}`;
        if(dbg && (!DBGPAT || pats.includes(DBGPAT))){ if(--dbgLeft <= 0) dbg = false; const get = (o, p) => p.split("/").filter(Boolean).reduce((q, k2) => q && q[k2], o);
          const A = level(x.state, 0), B = level(lean(n, v), 0);
          console.log("DBG", me, tag, JSON.stringify(a)); console.log("  PATS", pats.slice(0, 300)); d.slice(0, +(process.env.LEANDBGP || 4)).forEach(p => console.log("  ", p, String(JSON.stringify(get(A, p))).slice(0, 110), "|", String(JSON.stringify(get(B, p))).slice(0, 110)));
          if(process.env.LEANDBGPR){ const pr = st => st.prompt && JSON.stringify({side: st.prompt.side, tag: st.prompt.tag, src: st.prompt.src, title: String(st.prompt.title || "").slice(0, 60), cards: (st.prompt.cards || []).map(c => c && (c.name || c.uid))}).slice(0, 400);
            console.log("   v", v, "lean ", pr(x.state)); console.log("   truth", pr(lean(n, v))); console.log("   real ", pr(n)); }
          if(process.env.LEANDBGPE){ const pe = st => JSON.stringify(st.pending && {...st.pending, card: st.pending.card && st.pending.card.name}).slice(0, 300);
            console.log("   lean ", pe(x.state)); console.log("   truth", pe(lean(n, v))); console.log("   real ", pe(n)); }
          if(process.env.LEANDBGZ){ const z = process.env.LEANDBGZ, f = 1 - v, zs = st => (st.sides[f][z] || []).map(c => c.uid + (c.name ? ":" + c.name : "")).join(" ");
            console.log("   before", zs(lean(g, v))); console.log("   lean  ", zs(x.state)); console.log("   truth ", zs(lean(n, v))); console.log("   real  ", zs(n)); } }
      }
      g = n; break;
    }
    if(!moved) break;
  }
}
const pct = (a, b) => (100 * a / Math.max(1, b)).toFixed(1) + "%", seats = 2 * T.steps;
console.log(`games ${T.games}  steps ${T.steps}  seat-steps ${seats}`);
console.log(`OK ${T.ok} (${pct(T.ok, seats)})  READ-but-matched ${T.read} (${pct(T.read, seats)})  DIVERGED ${T.div} (${pct(T.div, seats)})  REFUSED ${T.ref} (${pct(T.ref, seats)})`);
if(OWN) console.log(`--own: ${RT.steps} steps; actor sent reveals ${RT.actor}, the other seat answered ${RT.foe} (round trips), both ${RT.both}; differs from the referee's rv ${RT.mism}`);
console.log("\nFIRST DIVERGENCE PER HERO (the seat whose lean reducer broke):");
for(const h of heroes) console.log("  " + h.padEnd(10), T.first[h] || "(none)");
const list = (title, o) => { console.log("\n" + title); Object.entries(o).sort((p, q) => q[1] - p[1]).slice(0, ALL ? 1e9 : 25).forEach(([k, c]) => {
  console.log(String(c).padStart(7), k); if(EX) (T.ex[k] || []).forEach(e => console.log("          e.g.", e)); }); };
list("RANKED READER PATHS behind a divergence (engine frame .field read on a hidden foe card, seat-steps counted):", T.frames);
list("DIVERGENCES WITH NO READ (paths that differ: a value the seat cannot compute):", T.paths);
list("REFUSED / THREW on the lean state:", T.refusals);
list("READ BUT MATCHED (benign today; still a read of a hidden card):", T.readOnly);
