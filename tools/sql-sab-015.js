/* tools/sql-sab-015.js — SABOTAGE 015_clock.sql ON PGLITE: each edit must make the file's own self-check raise. PGLITE_DIR=<scratch with @electric-sql/pglite> node tools/sql-sab-015.js. Offline; NOT part of npm test. */
const path=require("path"),fs=require("fs");
const {PGlite}=require(require.resolve("@electric-sql/pglite",{paths:[process.env.PGLITE_DIR]}));
const D=path.join(__dirname,"..","server","supabase")+path.sep;
const base=fs.readFileSync(D+"015_clock.sql","utf8");
const pre=["001_tables.sql","002_players.sql","003_names.sql","004_recovery.sql","005_table_cap.sql","006_ratings.sql","007_forfeit.sql","008_ladder.sql","009_seek.sql","010_rating_window.sql","011_seek_wait.sql","012_my_games.sql","013_reports.sql","014_seek_lean.sql"].map(f=>fs.readFileSync(D+f,"utf8"));
const S=[
 ["how list not widened", s=>s.replace("check (how in ('life', 'concession', 'stalemate', 'forfeit', 'clock'))","check (how in ('life', 'concession', 'stalemate', 'forfeit'))")],
 ["function list not widened", s=>s.replace("p_how not in ('life', 'concession', 'stalemate', 'forfeit', 'clock')","p_how not in ('life', 'concession', 'stalemate', 'forfeit')")],
 ["function still refuses a clock draw", s=>s.replace("if p_how <> 'clock' and (p_how = 'stalemate')","if (p_how = 'stalemate')")],
 ["function takes any draw", s=>s.replace("  if p_how <> 'clock' and (p_how = 'stalemate') <> (p_winner is null) then raise exception 'result_record: a draw is a stalemate or a level Last Light'; end if;\n","").replace("check (how = 'clock' or (how = 'stalemate') = (winner is null))","check (true)")],
 ["table keeps 006's draw rule", s=>s.replace("    execute format('alter table public.results drop constraint %I', c);","    null;")],
 ["table takes any draw", s=>s.replace("check (how = 'clock' or (how = 'stalemate') = (winner is null))","check (true)")],
 ["anon may record", s=>s.replace(/revoke all on function (public\.result_record\([^)]*\)) from public, anon, authenticated;/,"grant execute on function $1 to anon;")],
];
(async()=>{let miss=0;
 for(const [name,f] of S){
  const sql=f(base); if(sql===base){console.log("SABOTAGE DID NOT APPLY:",name);miss++;continue;}
  const db=new PGlite(); await db.exec("create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;");
  for(const p of pre) await db.exec(p);
  try{const r=await db.exec(sql); const last=r[r.length-1].rows[0]; console.log("NOT CAUGHT:",name,JSON.stringify(last));miss++;}
  catch(e){console.log("caught:",name,"-",e.message.slice(0,110));}
 }
 console.log("sabotages:",S.length,"uncaught/unapplied:",miss);process.exit(miss?1:0);
})();
