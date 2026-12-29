/* ============================================================
   tools/witness.js — ALPHA P1, THE WITNESS (census half)

       node tools/witness.js                    # every hero pair incl. mirrors, both turn orders, 1 seed, Sharp vs Sharp
       node tools/witness.js '' '' 2            # 2 seeds a pair-order
       node tools/witness.js kayo,fai '' 1      # a slice (seat-0 heroes, seat-1 heroes; '' = all)
       node tools/witness.js '' '' 1 --steady   # the rule pilot (fast; a smoke run, not the census)
       node tools/witness.js '' '' 1 --write    # also write WITNESS.md + witness.json (GENERATED: rerun, never hand-edit)
       --jobs=N                                 # N worker processes (default 4), sharded by seat-0 hero, merged

   WHAT IT COUNTS. Self-play is the AI training ground, and every game it plays already resolves printed text. The
   witness makes that coverage explicit: for every card of every hero deck, how often it was PLAYED, BLOCKED with,
   ACTIVATED and PITCHED, which op kinds resolved FROM it, and which of its printed clauses those ops answer.

   WHERE THE OPS COME FROM: the engine's own record, never a re-parse. `engine/effects.js`'s `runOps` calls an optional
   context `tap(srcName, op)` for every op it resolves (a listener: no board passes one). This tool hands that tap in by
   wrapping `makeEffects` before the judge first builds its context, and switches it ON only while `selfplay.play`'s
   one drive loop runs `judge.reduce` — the pilot's own search (Sharp reduces thousands of hypothetical lines) is off.

   A CLAUSE IS "FIRED" when an op of a kind that the parser's own `classifyClause` gives for that clause resolved from a
   card of that name. A clause the parser reads WITHOUT ops (a play restriction, a clash trigger, a cost, a keyword the
   engine applies in place) is UNTRACKED here — this census cannot see it, and says so rather than calling it idle.
   Counts are keyed by CARD NAME across every deck that runs the name (both copies in a mirror count once each).
   THE ORACLE (P2, `tools/oracle.js`): the same tap hears the state before and after every op, and each op kind the
   oracle knows is checked against what it claims (draw → the hand grew …). A contradiction is listed with the seed,
   hero pair, turn order and action index to replay (`selfplay.match(h0, h1, seed, first)`, Sharp vs Sharp, then the
   n-th action). The NOOPS THAT RESOLVED are listed too, by reason and card: a printed clause that resolved as a noop
   (honoured elsewhere, as its reason says, or skipped), the honest-gap list P6–P11 start from (quiet noops — standing facts like a printed keyword — are not gaps).
   ============================================================ */
"use strict";
const fs = require("fs"), path = require("path");
const E = require("../engine/effects.js");
const P = require("../engine/parser.js");

/* THE TAP, installed before anything builds an effects context. */
const O = require("./oracle.js");
let tapOn = false, buf = [], orc = O.make();
const _make = E.makeEffects;
E.makeEffects = ctx => _make({...ctx, tap: (src, op, phase, g) => {
  if(!tapOn) return;
  if(phase !== "post") buf.push([src || "", op && op[0], op && op[0] === "noop" ? String(op[1]) : null]);
  if(phase) orc.tap(src, op, phase, g);
}});

const S = require("./selfplay.js");
const {W, J, SP} = S;

function deckList(k){
  const out = {hero: null, cards: []};
  for(const line of String(W.DECKS[k] || "").split("\n")){
    const [q, name] = line.split("|");
    if(!name) continue;
    if(q === "H") out.hero = name; else out.cards.push({name, gear: q === "G"});
  }
  const seen = new Set();
  out.cards = out.cards.filter(c => !seen.has(c.name) && seen.add(c.name));
  return out;
}

/* An ACTIVATED ABILITY rides its powCard's uid: "gp"+uid for a gear piece, "bp"+uid for an arena permanent
   (`build.boardPow`). P12b: the prefix is stripped and the ability credited to the card that prints it, so an
   ally's or an equipment's ability counts as that card ACTIVATED. A board entry is `{uid, kind, card}`: its card. */
function cardByUid(g, uid){
  if(uid == null) return null;
  const pre = typeof uid === "string" ? (uid.match(/^(bp|gp)(.+)$/) || null) : null;
  const want = pre ? pre[2] : uid;
  if(!pre){ const m = S.heldCards(g); if(m.has(uid)) return m.get(uid); }
  for(const sd of g.sides || []) for(const c of [].concat(pre && pre[1] === "bp" ? [] : sd.gear || [], pre && pre[1] === "gp" ? [] : sd.board || [], !pre && sd.arsenal ? [sd.arsenal] : []))
    if(c && String(c.uid) === String(want)) return c.card && !c.name ? c.card : c;
  return null;
}

/* PRINTED GO AGAIN IS A FLAG, NOT AN OP (P12b). `fxParse(c).ga` is a standing fact the engine applies in place, so
   no op of kind `ga` ever resolves from a card that simply prints "Go again" — every such clause read NEVER FIRED.
   It is credited here instead, once per play of a card whose parse says the go again is printed and unconditional,
   and once per activation of an ability whose own line ends "Go again" (the gear `pow.ga`, the arena powCard's kw).
   A CONDITIONAL go again ("if ..., this gets go again") is not in that flag and stays op-counted. */
const B = require("../engine/build.js");
function printedGa(before, a, c){
  try {
    /* a play: the card's own go again, never one its ability line prints (Cutty Shark) — judge's hand reader */
    if(a.t === "play") return !P.abilityGa(c) && P.fxParse(c).ga === true;
    if(a.t !== "activate") return false;
    const u = String(a.uid);
    if(/^gp/.test(u)) return !!(c.pow && c.pow.ga);
    for(const sd of before.sides || []) for(const b of sd.board || []){
      if(!b) continue;
      if("bp" + b.uid === u){ const pc = B.boardPow(b); return !!(pc && (pc.kw || []).includes("Go again")); }
      if(String(b.uid) === u) return !!(b.kind === "ally" && (P.allyAttack(b.card) || {}).ga);   /* an ally's swing */
    }
    for(const sd of before.sides || []) for(const x of sd.gear || []){
      if(!x || String(x.uid) !== u) continue;
      if(x.power != null) return !!P.attackLineGa(x);                                            /* a weapon's swing */
      /* an equipment's ability: `execute` asks its powCard's own parse (the whole line, "... Go again"), not `pow.ga`,
         which reads only a go again right after the first sentence (Death Dealer, Bull's Eye Bracers, Stand Strong) */
      return !!(x.powCard ? P.fxParse(x.powCard).ga === true : x.pow && x.pow.ga);
    }
  } catch(e){ return false; }
  return false;
}

/* The census: name -> {played, blocked, activated, pitched, ops: {kind: n}, games: Set-size via last game id}. */
function census(opts){
  const heroes = W.HEROES.map(h => h.k);
  const A = opts.a && opts.a.length ? opts.a : heroes, B = opts.b && opts.b.length ? opts.b : heroes;
  const C = {}, cardObj = {}, gamesOf = {}, equipped = new Set();
  const row = n => C[n] || (C[n] = {played: 0, blocked: 0, activated: 0, pitched: 0, ops: {}, games: 0});
  const meta = {games: 0, over: 0, draws: 0, stalls: 0, errors: 0, ops: 0, unattributed: 0, pilot: opts.steady ? "steady" : "sharp", stallGames: [],
    checked: {}, contra: [], noops: {}};
  let gid = 0;
  const pilot = opts.steady ? SP.act : (n, s) => SP.act(n, s, {search: true});
  for(const h0 of A) for(const h1 of B) for(let sd = 1; sd <= opts.seeds; sd++) for(const first of [0, 1]){
    const g = S.match(h0, h1, sd * 7919 + heroes.indexOf(h0) * 31 + heroes.indexOf(h1), first);
    gid++;
    for(const side of g.sides) for(const z of ["deck", "hand", "gear"]) for(const c of side[z] || [])
      if(c && c.name && !cardObj[c.name]) cardObj[c.name] = c;
    for(const side of g.sides) for(const c of side.gear || []) if(c && c.name) equipped.add(c.name);
    const touch = n => { const r = row(n); if(gamesOf[n] !== gid){ gamesOf[n] = gid; r.games++; } return r; };
    const seed = sd * 7919 + heroes.indexOf(h0) * 31 + heroes.indexOf(h1);
    let step = 0;
    const act = (n, s) => { tapOn = false; buf = []; orc = O.make(); const a = pilot(n, s); tapOn = true; return a; };
    const r = S.play(g, 4000, {act, observe(before, after, a){
      tapOn = false;
      for(const [src, kind, why] of buf){
        meta.ops++;
        if(kind === "noop" && !P.noopIsQuiet(why)){ const key = why + "\u0000" + (src || "(no card)"); meta.noops[key] = (meta.noops[key] || 0) + 1; }
        if(!src){ meta.unattributed++; continue; }
        /* P12b: an ability's or a rider's ops run under its powCard's name ("Knucklehead — ability", "Chokeslam —
           crush", "Azalea — hero power"); they are the card's own printed clauses, so they are credited to the card. */
        const x = touch(String(src).replace(/ \u2014 [a-z ]+$/, "")); x.ops[kind] = (x.ops[kind] || 0) + 1;
      }
      for(const [k, n] of Object.entries(orc.checked)) meta.checked[k] = (meta.checked[k] || 0) + n;
      for(const f of orc.found) meta.contra.push({...f, h0, h1, seed, first, step, action: a && a.t});
      buf = []; orc = O.make(); step++;
      const kind = {play: "played", defend: "blocked", activate: "activated", paySel: "pitched"}[a.t];
      if(!kind) return;
      for(const uid of [].concat(a.uid != null ? [a.uid] : [], a.uids || [])){
        const c = cardByUid(before, uid);
        if(!c || !c.name) continue;
        const x = touch(c.name); x[kind]++;
        if(printedGa(before, a, c)) x.ops.ga = (x.ops.ga || 0) + 1;
      }
    }});
    tapOn = false; buf = [];
    meta.games++;
    const cl = S.classify(r.game || r.state || r.g || {});
    if(r.errs && r.errs.length) meta.errors += r.errs.length;
    if(cl === "STALL"){ meta.stalls++; meta.stallGames.push(`${h0} v ${h1} seed ${seed} first ${first}`); } else if(cl === "DRAW") meta.draws++; else meta.over++;
  }
  return {C, cardObj, meta, A, B, equipped};
}

/* A clause's op kinds, from the parser's own reader. */
function clauseKinds(text){
  let r; try { r = P.classifyClause(text); } catch(e){ return null; }
  if(!r || r.status !== "run") return null;
  /* P12b: a crush rider is a WRAPPER — `["crushRider", 4, [inner ops]]` — and what resolves (under "<card> — crush")
     is its inner ops, so the clause answers to their kinds. */
  const ks = (r.ops || []).flatMap(o => o && o[0] === "crushRider" && Array.isArray(o[2]) ? o[2].map(x => x && x[0]) : [o && o[0]])
    .filter(k => k && k !== "noop");
  return ks.length ? [...new Set(ks)] : null;
}

function judgeCard(name, C, cardObj){
  const r = C[name] || {played: 0, blocked: 0, activated: 0, pitched: 0, ops: {}, games: 0};
  const c = cardObj[name];
  const clauses = c ? (P.fxParse(c).clauses || []).map(cl => {
    const ks = clauseKinds(cl.t);
    if(!ks) return {t: cl.t, st: cl.st, verdict: "untracked"};
    const n = ks.reduce((s, k) => s + (r.ops[k] || 0), 0);
    return {t: cl.t, st: cl.st, kinds: ks, fired: n, verdict: n ? "fired" : "never"};
  }) : [];
  const used = r.played + r.blocked + r.activated;
  return {name, ...r, used, clauses};
}

function report(res, opts){
  const {C, cardObj, meta, equipped} = res;
  const decks = {};
  for(const h of W.HEROES){
    const d = deckList(h.k);
    const hero = judgeCard(d.hero, C, cardObj);
    decks[h.k] = {hero: d.hero, heroOps: hero.ops, cards: d.cards.map(x => ({...judgeCard(x.name, C, cardObj), gear: x.gear}))};
  }
  const ver = (fs.readFileSync(path.join(__dirname, "..", "data", "site.js"), "utf8").match(/APP_VER\s*=\s*"([^"]+)"/) || [])[1];
  const L = [];
  L.push("# WITNESS — what self-play actually resolved, card by card (GENERATED)");
  L.push("");
  L.push("Generated by `node tools/witness.js '' '' " + opts.seeds + (opts.steady ? " --steady" : "") + " --write` — rerun it, never hand-edit. The method is in the tool's header.");
  L.push("");
  L.push(`v${ver} · ${meta.games} games (every hero pair incl. mirrors, both turn orders, ${opts.seeds} seed(s)) · pilot: ${meta.pilot === "sharp" ? "Sharp vs Sharp" : "Steady vs Steady"} · ${meta.over} won · ${meta.draws} drawn · ${meta.stalls} stalls · ${meta.errors} refusals · ${meta.ops} ops resolved (${meta.unattributed} with no source card).`);
  if(meta.stallGames.length) L.push("", "**STALLS (a game that hit the step limit; replay with `selfplay.match(h0, h1, seed, first)` under Sharp):** " + meta.stallGames.join(" · "));
  const ck = Object.entries(meta.checked || {}).sort((x, y) => y[1] - x[1]);
  L.push("", `**THE ORACLE (P2):** ${ck.reduce((s, [, n]) => s + n, 0)} ops checked against the state after them (${ck.map(([k, n]) => k + " " + n).join(" · ")}) · **${(meta.contra || []).length} contradictions**.`);
  if((meta.contra || []).length){
    L.push("", "Replay: `selfplay.match(h0, h1, seed, first)` under Sharp vs Sharp, to the listed action index (0-based, every reduced action counts).", "");
    const by = {};
    for(const c of meta.contra){ const key = c.kind + " · " + c.src + " · " + c.why.replace(/-?\d+/g, "#"); (by[key] = by[key] || []).push(c); }
    for(const [key, cs] of Object.entries(by).sort((x, y) => y[1].length - x[1].length)){
      const c = cs[0];
      L.push(`- **${key}** ×${cs.length} — first: ${c.h0} v ${c.h1} seed ${c.seed} first ${c.first} action ${c.step} (${c.action}): ${c.why}`);
    }
  }
  const nz = Object.entries(meta.noops || {}).map(([k, n]) => { const [why, src] = k.split("\u0000"); return {why, src, n}; });
  const byWhy = {};
  for(const x of nz) (byWhy[x.why] = byWhy[x.why] || []).push(x);
  const whys = Object.entries(byWhy).map(([why, xs]) => ({why, xs: xs.sort((p, q) => q.n - p.n), n: xs.reduce((s, x) => s + x.n, 0)})).sort((p, q) => q.n - p.n);
  L.push("", `**NOOPS THAT RESOLVED IN PLAY (the honest-gap list P6–P11 start from):** ${nz.reduce((s, x) => s + x.n, 0)} resolutions of ${whys.length} reasons across ${new Set(nz.map(x => x.src)).size} cards (quiet noops — standing facts — left out). Each is a printed clause that resolved as a noop in a real game: its reason either names where it is honoured instead (a cost, a restriction, a static read elsewhere) or names a skip. P6–P11 confirm each one with a scene.`, "");
  L.push("| times | reason (the noop's own words) | cards (times) |", "|---|---|---|");
  for(const w of whys) L.push(`| ${w.n} | ${w.why.replace(/\|/g, "/")} | ${w.xs.map(x => `${x.src} (${x.n})`).join(" · ")} |`);
  L.push("");
  L.push("Per deck: **NEVER USED** = never played, blocked with or activated (pitching alone does not count) · **NEVER FIRED** = a printed clause the parser gives ops for, and no op of those kinds resolved from the card · **untracked** = a clause read without ops (restrictions, clash triggers, keywords applied in place), which this census cannot see. Each idle card or clause needs a scene that forces it (P6–P11) or an AI policy that uses it (P12).");
  L.push("");
  const tot = {cards: 0, unused: 0, clauses: 0, never: 0, untracked: 0};
  for(const [k, d] of Object.entries(decks)){
    const unused = d.cards.filter(c => !c.used && !c.gear), gearIdle = d.cards.filter(c => c.gear && equipped.has(c.name) && !c.used && !Object.keys(c.ops).length),
      gearOff = d.cards.filter(c => c.gear && !equipped.has(c.name));
    const never = []; let nc = 0, nu = 0;
    for(const c of d.cards) for(const cl of c.clauses){ nc++; if(cl.verdict === "never") never.push(`${c.name}: “${cl.t}” (${cl.kinds.join(", ")})`); if(cl.verdict === "untracked") nu++; }
    tot.cards += d.cards.length; tot.unused += unused.length; tot.clauses += nc; tot.never += never.length; tot.untracked += nu;
    L.push(`## ${k} — ${d.hero}`);
    L.push("");
    L.push(`${d.cards.length} cards · ${unused.length} never used · gear never used: ${gearIdle.length} · clauses ${nc}: ${nc - never.length - nu} fired, ${never.length} never fired, ${nu} untracked · hero ability ops: ${Object.entries(d.heroOps).map(([a, n]) => a + " " + n).join(", ") || "none"}`);
    L.push("");
    if(unused.length) L.push("- **NEVER USED:** " + unused.map(c => c.name + (c.pitched ? ` (pitched ${c.pitched})` : "")).join(" · "));
    if(gearIdle.length) L.push("- **GEAR NEVER USED:** " + gearIdle.map(c => c.name).join(" · "));
    if(gearOff.length) L.push("- gear never equipped (the build's choice, not idle): " + gearOff.map(c => c.name).join(" · "));
    for(const s of never) L.push("- **NEVER FIRED:** " + s);
    L.push("");
    L.push("| card | games | played | blocked | activated | pitched | ops fired |");
    L.push("|---|---|---|---|---|---|---|");
    for(const c of d.cards) L.push(`| ${c.name}${c.gear ? " (gear)" : ""} | ${c.games} | ${c.played} | ${c.blocked} | ${c.activated} | ${c.pitched} | ${Object.entries(c.ops).map(([a, n]) => a + " " + n).join(", ")} |`);
    L.push("");
  }
  L.splice(6, 0, `**Totals:** ${tot.cards} deck entries · ${tot.unused} never used · ${tot.clauses} clauses: ${tot.never} never fired, ${tot.untracked} untracked.`, "");
  return {md: L.join("\n") + "\n", json: {ver, meta, opts: {seeds: opts.seeds, pilot: meta.pilot}, decks, census: C}, tot};
}

/* Merge shard censuses (the `--jobs` run): counts add, games add, the card objects and equipped names union. */
function merge(parts){
  const C = {}, cardObj = {}, equipped = new Set(), meta = {games: 0, over: 0, draws: 0, stalls: 0, errors: 0, ops: 0, unattributed: 0, pilot: parts[0].meta.pilot, stallGames: [],
    checked: {}, contra: [], noops: {}};
  for(const p of parts){
    for(const k of Object.keys(meta)) if(typeof meta[k] === "number") meta[k] += p.meta[k];
    meta.stallGames.push(...(p.meta.stallGames || []));
    meta.contra.push(...(p.meta.contra || []));
    for(const f of ["checked", "noops"]) for(const [k, n] of Object.entries(p.meta[f] || {})) meta[f][k] = (meta[f][k] || 0) + n;
    Object.assign(cardObj, p.cardObj);
    (p.equipped || []).forEach(n => equipped.add(n));
    for(const [n, r] of Object.entries(p.C)){
      const x = C[n] || (C[n] = {played: 0, blocked: 0, activated: 0, pitched: 0, ops: {}, games: 0});
      for(const k of ["played", "blocked", "activated", "pitched", "games"]) x[k] += r[k];
      for(const [o, v] of Object.entries(r.ops)) x.ops[o] = (x.ops[o] || 0) + v;
    }
  }
  return {C, cardObj, meta, equipped};
}

if(require.main === module){
  const argv = process.argv.slice(2), flags = argv.filter(a => a.startsWith("--")), pos = argv.filter(a => !a.startsWith("--"));
  const flag = name => { const f = flags.find(a => a.startsWith(name + "=")); return f ? f.slice(name.length + 1) : null; };
  const list = s => (s || "").split(",").map(x => x.trim()).filter(Boolean);
  const opts = {a: list(pos[0]), b: list(pos[1]), seeds: +(pos[2] || 1), steady: flags.includes("--steady")};
  const t0 = Date.now();
  const shard = flag("--shard"), raw = flag("--raw");
  if(shard){
    /* a child of `--jobs`: the seat-0 heroes whose index ≡ i (mod n), raw census to `--raw=<file>` */
    const [i, n] = shard.split("/").map(Number);
    const all = opts.a.length ? opts.a : W.HEROES.map(h => h.k);
    const mine = all.filter((_, j) => j % n === i);
    const res = mine.length ? census({...opts, a: mine})
      : {C: {}, cardObj: {}, equipped: new Set(), meta: {games: 0, over: 0, draws: 0, stalls: 0, errors: 0, ops: 0, unattributed: 0, pilot: opts.steady ? "steady" : "sharp", stallGames: [], checked: {}, contra: [], noops: {}}};
    fs.writeFileSync(raw, JSON.stringify({...res, equipped: [...res.equipped]}));
    process.exit(0);
  }
  const jobs = +(flag("--jobs") || 4);
  const os = require("os"), cp = require("child_process");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "witness-"));
  const kids = [...Array(jobs).keys()].map(i => new Promise((ok, no) => {
    const f = path.join(tmp, i + ".json");
    const c = cp.spawn(process.execPath, [__filename, ...pos.map(x => x), ...flags.filter(x => !x.startsWith("--write")), `--shard=${i}/${jobs}`, `--raw=${f}`], {stdio: "inherit"});
    c.on("exit", code => code === 0 ? ok(JSON.parse(fs.readFileSync(f, "utf8"))) : no(new Error("shard " + i + " exit " + code)));
  }));
  Promise.all(kids).then(parts => {
    const res = merge(parts);
    const out = report(res, opts);
    const m = res.meta;
    console.log(`witness: ${m.games} games · ${m.stalls} stalls · ${m.errors} refusals · ${m.ops} ops · ${Object.values(m.checked).reduce((s, n) => s + n, 0)} checked · ${m.contra.length} contradictions · ${out.tot.unused} cards never used · ${out.tot.never} clauses never fired · ${out.tot.untracked} untracked · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    if(flags.includes("--write")){
      const root = path.join(__dirname, "..");
      fs.writeFileSync(path.join(root, "WITNESS.md"), out.md);
      fs.writeFileSync(path.join(root, "witness.json"), JSON.stringify(out.json));
      console.log("wrote WITNESS.md + witness.json");
    }
    fs.rmSync(tmp, {recursive: true, force: true});
  }).catch(e => { console.error(e.message); process.exit(1); });
}
module.exports = {census, report, merge, deckList, clauseKinds, cardByUid, printedGa};
