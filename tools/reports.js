#!/usr/bin/env node
/* ============================================================================================================
   tools/reports.js — THE JUDGE'S INBOX (v7.26)

   The JUDGE!! button on both pages sends its report to the function `table` ({op:"report"}), which stores it in
   `public.reports` (server/supabase/013_reports.sql). This is how a session READS them: through the Supabase
   Management API's SQL endpoint, with the access token the cloud environment's proxy injects for api.supabase.com
   (never in the repo, never in chat). Nothing here runs in `npm test` except `replay`, which a drill calls directly.

     node tools/reports.js                       the newest 20 reports that are not closed (new + seen)
     node tools/reports.js --all [--limit N]     every status
     node tools/reports.js --status new          one status: new | seen | fixed | wontfix | dup
     node tools/reports.js --source playtester   one source (crescendo = a player at play.html, playtester = tools/judge-send.js or
                                                 an outside tester's script; --not-source playtester hides them); combines with the above
     node tools/reports.js show <id|J123>        the summary, the note, invariants, events, the feed's tail; writes the
                                                 whole report to <scratch or cwd>/report-J123.json (--out DIR)
     node tools/reports.js replay <id|J123>      deals the game again from the report's recipe, applies every recorded
                                                 action through judge.reduce, and says whether it lands on the reported
                                                 board (wire.hash) — the report becomes the game itself. --file F replays a
                                                 saved report file instead of fetching one.
     node tools/reports.js mark <id> <status> [triage words]     the operator's triage (report_mark)

   Triage etiquette: mark a report `seen` once read, `fixed` with the release that fixed it ("v7.27: ..."), `dup`
   with the id it repeats, `wontfix` with the reason. The inbox caps itself at 5000 open reports (new + seen), so
   closing is what keeps it open for testers.
   ============================================================================================================ */
"use strict";
const fs = require("fs"), path = require("path");
const { spawnSync } = require("child_process");
if(require.main === module && process.env.HTTPS_PROXY && !process.env.NODE_USE_ENV_PROXY){
  const r = spawnSync(process.execPath, process.argv.slice(1), { stdio: "inherit", env: { ...process.env, NODE_USE_ENV_PROXY: "1", NODE_NO_WARNINGS: "1" } });
  process.exit(r.status == null ? 1 : r.status);
}
const REF = "fokcpzplomjsraquaaid";
const API = "https://api.supabase.com/v1/projects/" + REF + "/database/query";
const STATUSES = ["new", "seen", "fixed", "wontfix", "dup"];

/* ONE SQL statement through the Management API. Values are passed as SQL literals built here (the endpoint takes a bare
   query string), so every value goes through `lit` — numbers are checked to be integers, text is quoted and doubled. */
const lit = v => v == null ? "null" : typeof v === "number" ? (Number.isInteger(v) ? String(v) : (() => { throw new Error("not an integer: " + v); })())
  : "'" + String(v).replace(/'/g, "''") + "'";
async function sql(q){
  const r = await fetch(API, { method: "POST", headers: { authorization: "Bearer dummy", "content-type": "application/json" }, body: JSON.stringify({ query: q }), signal: AbortSignal.timeout(30000) });
  const t = await r.text();
  if(!r.ok) throw new Error("the Management API answered " + r.status + ": " + t.slice(0, 300));
  return JSON.parse(t);
}
const idOf = s => { const m = /^J?([0-9]{1,12})$/i.exec(String(s || "")); if(!m) throw new Error("a report id is a number or J<number>: " + s); return +m[1]; };

/* ---- the replay: a report's recipe + actions -> the state it describes ------------------------------------------- */
function pageEnv(){
  const { loadData } = require(path.join(__dirname, "..", "test", "helpers", "extract.js"));
  const W = loadData(), E = {};
  for(const [k, f] of Object.entries({ DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnLocal: "local",
    DawnView: "view", DawnWire: "wire", DawnInvariants: "invariants", DawnRNG: "rng", DawnRPS: "rps", DawnEffects: "effects", DawnParser: "parser", DawnAnnounce: "announce" })) E[k] = require(path.join(__dirname, "..", "engine", f + ".js"));
  return { ...W, ...E, DAWN_POOL: require(path.join(__dirname, "..", "data", "pool.js")) };
}
/* -> {ok, steps, refusedAt?, reason?, hash, matches (null when the report carries no hash), state} */
function replay(rep, env){
  env = env || pageEnv();
  const S = require(path.join(__dirname, "..", "ui", "session.js"));
  const r = rep && rep.replay;
  if(!r || !r.hero || r.seed == null) return { ok: false, reason: "this report carries no replay recipe (a classic-board or networked report, or a report before v7.26)" };
  if(!Array.isArray(r.actions)) return { ok: false, reason: "the report's action log was trimmed to fit the inbox (report.trimmed.replay)" };
  /* `askPitch` rides the recipe from v7.31 (a report before it was dealt without, and replays so) */
  let st = S.deal({ hero: r.hero, foe: r.foe, seed: String(r.seed), first: r.first === 1 ? 1 : 0, askPitch: r.askPitch === true, board: r.board || null, wear: r.wear }, env).state;
  for(let i = 0; i < r.actions.length; i++){
    const x = r.actions[i], out = env.DawnJudge.reduce(st, x.a, x.s);
    if(out.error) return { ok: false, steps: i, refusedAt: i, reason: "action " + i + " (seat " + x.s + ", " + JSON.stringify(x.a).slice(0, 120) + ") was refused: " + out.error, state: st };
    st = out.state;
  }
  const h = env.DawnWire.hash(st);
  return { ok: true, steps: r.actions.length, hash: h, matches: rep.hash ? h === rep.hash : null, state: st };
}

/* ---- the commands ---------------------------------------------------------------------------------------------- */
const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const pad = (s, n) => String(s == null ? "" : s).padEnd(n).slice(0, n);
function line(r){
  return pad("J" + r.id, 7) + " " + pad(String(r.at).slice(0, 16).replace("T", " "), 16) + " " + pad(r.status, 7) + " " + pad(r.kind || "-", 6) + " " + pad("v" + (r.app_ver || "?"), 6) + " "
    + pad(r.source || "", 10) + " " + pad(r.hero || "", 10) + " t" + pad(r.turn == null ? "?" : r.turn, 3) + " " + (r.inv ? "inv" + r.inv + " " : "") + JSON.stringify((r.note || "").slice(0, 90));
}
async function list(){
  const lim = Math.max(1, Math.min(500, +arg("--limit", 20) || 20));
  const st = arg("--status", null);
  if(st && !STATUSES.includes(st)) throw new Error("--status is one of " + STATUSES.join(" "));
  const src = arg("--source", null), notSrc = arg("--not-source", null);
  const conds = [process.argv.includes("--all") ? null : st ? "status = " + lit(st) : "status in ('new', 'seen')",
    src ? "source = " + lit(src) : null, notSrc ? "source is distinct from " + lit(notSrc) : null].filter(Boolean);
  const where = conds.length ? "where " + conds.join(" and ") : "";
  const rows = await sql("select id, at, status, kind, app_ver, source, hero, turn, inv, note from public.reports " + where + " order by id desc limit " + lim);
  const counts = await sql("select status, count(*)::int as n from public.reports group by status order by status");
  console.log("inbox: " + (counts.length ? counts.map(c => c.status + " " + c.n).join(" · ") : "empty"));
  for(const r of rows) console.log(line(r));
}
async function fetchOne(id){
  const rows = await sql("select id, at, status, kind, app_ver, data_ver, source, hero, turn, inv, note, triage, body from public.reports where id = " + lit(id));
  if(!rows.length) throw new Error("no report J" + id);
  return rows[0];
}
async function show(id){
  const r = await fetchOne(id), b = r.body || {};
  const dir = arg("--out", process.env.CLAUDE_SCRATCH || process.cwd());
  const file = path.join(dir, "report-J" + r.id + ".json");
  fs.writeFileSync(file, JSON.stringify(b, null, 2));
  console.log(line(r));
  console.log("data " + r.data_ver + " · page " + (b.page || "?") + " · seat " + b.mySeat + " · heroes " + JSON.stringify(b.heroes || []) + (r.triage ? " · triage: " + r.triage : ""));
  if(b.client) console.log("client " + b.client.w + "x" + b.client.h + " @" + b.client.dpr + " · " + b.client.ua);
  if(b.screen || b.lens) console.log((b.lens ? "lens " + b.lens + " · " : "") + (b.screen ? "screen " + JSON.stringify(b.screen) : ""));
  console.log("note: " + (r.note || "(none)"));
  console.log("invariants now: " + JSON.stringify(b.invariantsNow || []) + (b.invariantsError ? " · error: " + b.invariantsError : ""));
  if((b.events || []).length) console.log("events: " + JSON.stringify(b.events));
  console.log("replay: " + (b.replay ? (Array.isArray(b.replay.actions) ? b.replay.actions.length + " actions from seed " + b.replay.seed + (b.replay.clock ? " · practice clock on, " + b.replay.actions.filter(x => x.d).length + " played by it" : "") : "trimmed") : "none") + (b.trimmed ? " · trimmed " + JSON.stringify(b.trimmed) : ""));
  console.log("feed (last 15):");
  for(const f of (b.feed || []).slice(-15)) console.log("  " + (typeof f === "string" ? f : JSON.stringify(f)).slice(0, 160));
  console.log("whole report: " + file);
}
async function doReplay(id){
  let rep;
  const f = arg("--file", null);
  if(f) rep = JSON.parse(fs.readFileSync(f, "utf8"));
  else rep = (await fetchOne(id)).body;
  const out = replay(rep);
  if(!out.ok){ console.log("NO REPLAY: " + out.reason); process.exitCode = 1; return; }
  console.log("replayed " + out.steps + " actions: turn " + out.state.turn + ", life " + out.state.sides.map(s => s.hp).join("/") + ", hash " + out.hash
    + (out.matches === true ? " — LANDS ON THE REPORTED BOARD" : out.matches === false ? " — DIFFERS from the reported board (" + rep.hash + "): the recipe or the engine moved" : " (the report carries no hash)"));
  if(out.matches === false) process.exitCode = 1;
}
async function mark(id, status, words){
  if(!STATUSES.includes(status)) throw new Error("a status is one of " + STATUSES.join(" "));
  const r = await sql("select public.report_mark(" + lit(id) + ", " + lit(status) + ", " + lit(words || null) + ") as r");
  console.log("J" + id + " -> " + status + (words ? " (" + words + ")" : "") + " · " + JSON.stringify(r[0] && r[0].r));
}

if(require.main === module){
  const [cmd, a1, a2, ...rest] = process.argv.slice(2).filter((x, i, all) => !x.startsWith("--") && !(i > 0 && all[i - 1].startsWith("--") && ["--limit", "--status", "--out", "--file", "--source", "--not-source"].includes(all[i - 1])));
  const run = !cmd ? list() : cmd === "show" ? show(idOf(a1)) : cmd === "replay" ? doReplay(arg("--file") ? 0 : idOf(a1)) : cmd === "mark" ? mark(idOf(a1), a2, rest.join(" ")) : Promise.reject(new Error("commands: (none) | show <id> | replay <id> | mark <id> <status> [words]"));
  run.catch(e => { console.error(String(e.message || e)); process.exit(1); });
}
module.exports = { replay, pageEnv, STATUSES };
