#!/usr/bin/env node
/* ============================================================================================================
   tools/judge-send.js — FILE A JUDGE!! REPORT FROM A SCRIPT (2026-12-19)

   The in-game JUDGE!! button and this tool use the SAME door: one POST to the `table` function, op "report"
   (server/referee.js opReport -> 013_reports.sql report_put). Read the inbox with `node tools/reports.js`.

     POST  https://fokcpzplomjsraquaaid.supabase.co/functions/v1/table
     header  apikey: <the publishable key>      content-type: application/json
             (the key is PUBLIC — index.html ships it as SERVER_TABLE.key; nothing here is a secret. DAWN_SERVER_URL /
              DAWN_SERVER_KEY override both, for a staging project. Never commit a service key; none is needed.)
     body    {"op": "report", "report": {
               "note":     string, <= 2000 chars (may be empty: a screen is a report)
               "kind":     "rules" | "ai" | "screen" | "other"       (this tool's --category)
               "appVer":   string, <= 16 chars                       (--version, the build under test, e.g. "8.61")
               "lens":     "NEWBIE" | "REGULAR" | "PRO" | "CRITIC"   (--lens; free text <= 16 chars, kept in the body)
               "source":   "playtester" by default, <= 16 chars      (--source: keeps automated reports apart from players')
               "screen":   {name, w, h, band, dpr}   optional        (--screen '<json>' or @file; the phone's box and the page)
               "replay":   {hero, foe, seed, first, actions: [...]}  optional (--replay <file>: a game's recipe; null pre-game)
               "page": "play", "at": ISO time, "_v": 3 }}            (set here)
     200     {"ok": true, "ref": "J123"}                            -> this tool prints J123 and exits 0
     refused {"ok": false, "refused": "busy" | "too-big" | "bad-request" | "unavailable" | "internal"}  -> exit 1, the reason on stderr
     The whole report may be at most 200 KiB of JSON (server/referee.js REPORT_MAX).

   USAGE
     node tools/judge-send.js --lens REGULAR --version 8.61 --category screen --note "Title overflows at 375x548" \
         --screen '{"name":"title","w":375,"h":548,"band":"compact"}'
     node tools/judge-send.js --category rules --note "..." --replay report-replay.json
     --dry-run   print the JSON that would be sent and send nothing        --timeout <ms>   default 15000 (AbortController)
   EXIT  0 sent (the Jxx reference is the only stdout line) · 1 refused, unreachable, timed out or HTTP error · 2 bad arguments.
   Triage a filed report with `node tools/reports.js mark <id> <status>`; playtester reports are `source = playtester`.
   ============================================================================================================ */
"use strict";
const fs = require("fs"), path = require("path");
const { spawnSync } = require("child_process");
/* Node's fetch ignores HTTPS_PROXY unless asked (the cloud sandbox is behind one): re-run once with it on, as tools/reports.js does */
if(require.main === module && process.env.HTTPS_PROXY && !process.env.NODE_USE_ENV_PROXY){
  const r = spawnSync(process.execPath, process.argv.slice(1), { stdio: "inherit", env: { ...process.env, NODE_USE_ENV_PROXY: "1", NODE_NO_WARNINGS: "1" } });
  process.exit(r.status == null ? 1 : r.status);
}

const KINDS = ["rules", "ai", "screen", "other"];
const NOTE_MAX = 2000, REPORT_MAX = 200 * 1024;

/* the endpoint and the public key, from the environment or from the page's own data block (one hand-kept copy: index.html) */
function config(){
  let url = process.env.DAWN_SERVER_URL, key = process.env.DAWN_SERVER_KEY, fn = "table";
  if(!url || !key){
    const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
    const m = /window\.SERVER_TABLE\s*=\s*\{[^}]*\burl:\s*"([^"]+)"[^}]*\bkey:\s*"([^"]+)"/.exec(html);
    if(!m) throw new Error("could not read SERVER_TABLE from index.html (set DAWN_SERVER_URL and DAWN_SERVER_KEY)");
    url = url || m[1]; key = key || m[2];
  }
  return { url: url.replace(/\/+$/, ""), key, fn };
}

/* the report body from options -> {report} or throws a usage Error (exit 2) */
function buildReport(o){
  const usage = m => Object.assign(new Error(m), { usage: true });
  const kind = o.category == null ? null : String(o.category);
  if(kind !== null && !KINDS.includes(kind)) throw usage("--category is one of " + KINDS.join(", "));
  const note = o.note == null ? "" : String(o.note);
  if(note.length > NOTE_MAX) throw usage("--note is at most " + NOTE_MAX + " characters (" + note.length + ")");
  const source = o.source == null ? "playtester" : String(o.source);
  if(!source || source.length > 16) throw usage("--source is 1-16 characters");
  const lens = o.lens == null ? null : String(o.lens).slice(0, 16);
  const version = o.version == null ? null : String(o.version);
  if(version && version.length > 16) throw usage("--version is at most 16 characters");
  const json = (v, what) => { if(v == null) return null; try { return JSON.parse(String(v).startsWith("@") ? fs.readFileSync(String(v).slice(1), "utf8") : v); } catch(e){ throw usage(what + " is not JSON: " + e.message); } };
  let replay = null;
  if(o.replay != null){
    try { const j = JSON.parse(fs.readFileSync(o.replay, "utf8")); replay = j && j.replay ? j.replay : j; } catch(e){ throw usage("--replay " + o.replay + ": " + e.message); }
  }
  const report = { _what: "Dawnblade playtest report (tools/judge-send.js)", _v: 3, note, kind, page: "play", at: new Date().toISOString(), source,
    appVer: version, lens, screen: json(o.screen, "--screen"), replay };
  if(JSON.stringify(report).length > REPORT_MAX) throw usage("the report is over " + REPORT_MAX + " bytes");
  return report;
}

/* POST it, with a deadline. Resolves {ref} or rejects an Error whose message says what failed (the HTTP status, the refusal, the timeout). */
async function send(report, o){
  o = o || {};
  const c = config(), ms = o.timeout > 0 ? +o.timeout : 15000;
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  let resp, text;
  try {
    resp = await fetch(c.url + "/functions/v1/" + c.fn, { method: "POST", headers: { "content-type": "application/json", apikey: c.key },
      body: JSON.stringify({ op: "report", report }), signal: ac.signal });
    text = await resp.text();
  } catch(e){
    throw new Error(ac.signal.aborted ? "no answer in " + Math.round(ms / 1000) + " s (timed out)" : "could not reach the server: " + (e && e.cause && e.cause.code || e && e.message || e));
  } finally { clearTimeout(t); }
  if(!resp.ok) throw new Error("HTTP " + resp.status + (text ? " " + text.slice(0, 200) : ""));
  let j; try { j = JSON.parse(text); } catch(_){ throw new Error("an answer that is not JSON: " + text.slice(0, 120)); }
  if(!j || j.ok !== true) throw new Error("refused: " + (j && j.refused || "unknown") + (j && j.max ? " (max " + j.max + ")" : ""));
  if(!/^J[0-9]{1,12}$/.test(j.ref || "")) throw new Error("an answer with no reference: " + text.slice(0, 120));
  return { ref: j.ref };
}

function parseArgs(argv){
  const o = {}, flags = new Set(["dry-run"]);
  for(let i = 0; i < argv.length; i++){
    const a = argv[i];
    if(!a.startsWith("--")) throw Object.assign(new Error("unexpected argument: " + a), { usage: true });
    const k = a.slice(2);
    if(flags.has(k)) o[k] = true;
    else { if(i + 1 >= argv.length) throw Object.assign(new Error("--" + k + " needs a value"), { usage: true }); o[k] = argv[++i]; }
  }
  return o;
}

async function main(){
  let o, report;
  try { o = parseArgs(process.argv.slice(2)); report = buildReport(o); }
  catch(e){ console.error("judge-send: " + e.message + "\n(see the header of tools/judge-send.js)"); return 2; }
  if(o["dry-run"]){ console.log(JSON.stringify({ op: "report", report }, null, 2)); return 0; }
  try { const r = await send(report, o); console.log(r.ref); return 0; }
  catch(e){ console.error("judge-send: " + e.message); return 1; }
}

if(require.main === module) main().then(c => process.exit(c));
module.exports = { buildReport, send, config, KINDS };
