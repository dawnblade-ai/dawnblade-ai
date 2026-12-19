#!/usr/bin/env node
/* tools/dbcensus.js — S5 (PART 7's slim track): the live database's census, then (on purpose) the sweep.

   node tools/dbcensus.js            READ-ONLY. Every public table's rows and bytes, what the repo's own retention calls junk,
                                     and the rows only a person may judge (listed, never touched). Exit 0.
   node tools/dbcensus.js --sweep    deletes ONLY the junk rows below, one statement each, and prints the census again.

   WHAT COUNTS AS JUNK — each rule is the server's own, quoted from the SQL that already deletes it lazily (the sweep only does
   early what the next call would do anyway):
     tables             idle 48 h      001_tables.sql:48 / 005_table_cap.sql:41  `delete from public.tables where updated_at < now() - interval '48 hours'`
     seeks              unseen 60 s    009_seek.sql:54 (`seen_at < now() - make_interval(secs => p_ttl)`, "forgotten, taken or not"), p_ttl = server/referee.js SEEK_TTL
     recovery_attempts  older than 1 d 004_recovery.sql:73  `delete from public.recovery_attempts where at < now() - interval '1 day'`
     seek_wait_log      older than 7 d 011_seek_wait.sql:31 `delete from public.seek_wait_log where at < now() - interval '7 days'`
     self-check rows    'zz-%' ids, subjects and notes the SQL self-checks write and delete (001, 004, 008, 009, 011, 013); one left behind is junk.
   NEVER TOUCHED (S5's rule, user 2026-12-18): reports (any status), players and their identities/recovery codes (real or test: the
   "Lc" players are livecheck's one mark per run, tools/livecheck.js:18), results, ratings, auth.users.

   The access token is never here: the cloud proxy injects it for api.supabase.com (same call as tools/reports.js). */
"use strict";
const { spawnSync } = require("child_process");
if(require.main === module && process.env.HTTPS_PROXY && !process.env.NODE_USE_ENV_PROXY){
  const r = spawnSync(process.execPath, process.argv.slice(1), { stdio: "inherit", env: { ...process.env, NODE_USE_ENV_PROXY: "1", NODE_NO_WARNINGS: "1" } });
  process.exit(r.status == null ? 1 : r.status);
}
const REF = "fokcpzplomjsraquaaid";
const API = "https://api.supabase.com/v1/projects/" + REF + "/database/query";
const SEEK_TTL = 60;   /* server/referee.js SEEK_TTL (test/dbcensus.test.js keeps the two equal) */

async function sql(q){
  const r = await fetch(API, { method: "POST", headers: { authorization: "Bearer dummy", "content-type": "application/json" }, body: JSON.stringify({ query: q }), signal: AbortSignal.timeout(30000) });
  const t = await r.text();
  if(!r.ok) throw new Error("the Management API answered " + r.status + ": " + t.slice(0, 300));
  return JSON.parse(t);
}

/* the junk rules: [table, WHERE clause]. Plain SQL, no values from outside. */
const JUNK = [
  ["tables", "updated_at < now() - interval '48 hours' or id like 'zz-%'"],
  ["seeks", "seen_at < now() - make_interval(secs => " + SEEK_TTL + ") or player_id like 'zz-%'"],
  ["recovery_attempts", "at < now() - interval '1 day' or subject like 'zz-%'"],
  ["seek_wait_log", "at < now() - interval '7 days'"],
  ["results", "game_id like 'zz-%'"],
  ["reports", "note like 'zz-%'"],
];
/* the person's list: counted, never deleted */
const LOOK = [
  ["players named Lc… (livecheck test runs)", "select count(*) n from public.players where display_name like 'Lc%'"],
  ["nameless players never seen again", "select count(*) n from public.players where display_name is null and last_seen_at < created_at + interval '1 hour'"],
  ["used recovery codes", "select count(*) n from public.recovery where used_at is not null"],
  ["anonymous sign-ins (auth.users)", "select count(*) n from auth.users where is_anonymous"],
  ["wontfix reports", "select count(*) n from public.reports where status = 'wontfix'"],
];

async function census(){
  const tabs = await sql("select c.relname t, pg_total_relation_size(c.oid)::bigint bytes from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' order by bytes desc");
  const counts = {};
  for(const { t } of tabs) counts[t] = +(await sql("select count(*) n from public." + t.replace(/[^a-z_]/g, "")))[0].n;   /* names come from pg_class; kept to [a-z_] */
  const junk = {};
  for(const [t, w] of JUNK) if(t in counts) junk[t] = +(await sql("select count(*) n from public." + t + " where " + w))[0].n;
  const db = +(await sql("select pg_database_size(current_database()) b"))[0].b;
  const pub = tabs.reduce((s, r) => s + +r.bytes, 0);
  console.log("database " + (db / 1048576).toFixed(1) + " MB · public tables " + (pub / 1048576).toFixed(2) + " MB (the rest is Postgres and Supabase's own schemas)");
  console.log("table               rows   bytes    junk");
  for(const { t, bytes } of tabs) console.log(t.padEnd(18) + String(counts[t]).padStart(6) + String(Math.round(bytes / 1024) + "K").padStart(8) + String(t in junk ? junk[t] : "-").padStart(8));
  console.log("for the person (never swept):");
  for(const [label, q] of LOOK) console.log("  " + String((await sql(q))[0].n).padStart(5) + "  " + label);
  return Object.values(junk).reduce((s, n) => s + n, 0);
}

async function main(){
  const sweep = process.argv.includes("--sweep");
  const n = await census();
  if(!sweep){ console.log(n ? "\n" + n + " junk row(s): `node tools/dbcensus.js --sweep` removes them." : "\nno junk by the server's own rules."); return; }
  for(const [t, w] of JUNK){
    const r = await sql("with d as (delete from public." + t + " where " + w + " returning 1) select count(*) n from d");
    if(+r[0].n) console.log("swept " + r[0].n + " from " + t);
  }
  console.log("\nafter the sweep:");
  await census();
}

if(require.main === module) main().catch(e => { console.error(String(e.message || e)); process.exit(1); });
module.exports = { JUNK, LOOK, SEEK_TTL };
