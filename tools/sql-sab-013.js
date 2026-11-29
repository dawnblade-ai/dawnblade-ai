/* tools/sql-sab-013.js — SABOTAGE 013_reports.sql ON PGLITE: each edit must make the file's own self-check raise (or, for the grants and the caps,
   the probe below fail). PGLITE_DIR=<scratch with @electric-sql/pglite> node tools/sql-sab-013.js. Offline; NOT part of npm test. */
"use strict";
const path = require("path"), fs = require("fs");
const {PGlite} = require(require.resolve("@electric-sql/pglite", {paths: [process.env.PGLITE_DIR]}));
const base = fs.readFileSync(path.join(__dirname, "..", "server", "supabase", "013_reports.sql"), "utf8");
const S = [
  ["a kind off the list stored", s => s.replace("check (kind is null or kind in ('rules', 'ai', 'screen', 'other'))", "")],
  ["a long note stored", s => s.replace("check (length(note) <= 2000)", "")],
  ["any turn stored", s => s.replace("check (turn is null or (turn >= 0 and turn < 100000))", "")],
  ["an array body stored", s => s.replace("check (jsonb_typeof(body) = 'object' and octet_length(body::text) <= 262144)", "check (octet_length(body::text) <= 262144)")
                                  .replace("or jsonb_typeof(p_row->'body') is distinct from 'object' then", "then")],
  ["the kind not stored", s => s.replace("values (coalesce(p_row->>'note', ''), p_row->>'kind',", "values (coalesce(p_row->>'note', ''), null,")],
  ["the turn not stored", s => s.replace("p_row->>'hero', t,", "p_row->>'hero', null,")],
  ["mark does nothing", s => s.replace("update public.reports set status = p_status,", "update public.reports set status = status,")],
  ["RLS not forced", s => s.replace("alter table public.reports force row level security;", "")],
  ["anon may read", s => s.replace("revoke all on public.reports from anon, authenticated;", "grant select on public.reports to anon;")],
  ["anon may put", s => s.replace("revoke all on function public.report_put(jsonb) from public, anon, authenticated;", "grant execute on function public.report_put(jsonb) to anon;")],
  ["no hourly cap", s => s.replace("interval '1 hour') >= 120", "interval '1 hour') >= 1000000")],
  ["no total cap", s => s.replace("status in ('new', 'seen')) >= 5000", "status in ('new', 'seen')) >= 1000000")],
];
const put = db => db.query(`select public.report_put('{"note":"n","body":{"a":1}}'::jsonb) r`).then(x => x.rows[0].r);
(async () => {
  let miss = 0;
  for(const [name, f] of S){
    const sql = f(base);
    if(sql === base){ console.log("SABOTAGE DID NOT APPLY:", name); miss++; continue; }
    const db = new PGlite();
    await db.exec("create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;");
    try {
      await db.exec(sql);
      if(name === "no hourly cap"){ for(let i = 0; i < 120; i++) await put(db); const r = await put(db); if(r.busy){ console.log("NOT CAUGHT:", name); miss++; } else console.log("caught:", name, "- the 121st report in an hour was stored"); continue; }
      if(name === "no total cap"){ await db.exec("insert into public.reports (body, at) select '{}'::jsonb, now() - interval '2 hours' from generate_series(1, 5000)"); const r = await put(db); if(r.full){ console.log("NOT CAUGHT:", name); miss++; } else console.log("caught:", name, "- a report past 5000 open was stored"); continue; }
      console.log("NOT CAUGHT:", name); miss++;
    } catch(e){ console.log("caught:", name, "-", e.message.slice(0, 70)); }
  }
  console.log(miss ? miss + " sabotage(s) missed" : "all " + S.length + " sabotages caught");
  process.exit(miss ? 1 : 0);
})();
