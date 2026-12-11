/* tools/sql-sab-014.js — SABOTAGE 014_seek_lean.sql ON PGLITE: each edit must make the file's own self-check raise. PGLITE_DIR=<scratch with @electric-sql/pglite> node tools/sql-sab-014.js. Offline; NOT part of npm test. */
const path=require("path"),fs=require("fs");
const {PGlite}=require(require.resolve("@electric-sql/pglite",{paths:[process.env.PGLITE_DIR]}));
const D=path.join(__dirname,"..","server","supabase")+path.sep;
const base=fs.readFileSync(D+"014_seek_lean.sql","utf8");
const pre=["001_tables.sql","002_players.sql","003_names.sql","004_recovery.sql","005_table_cap.sql","006_ratings.sql","007_forfeit.sql","008_ladder.sql","009_seek.sql","010_rating_window.sql","011_seek_wait.sql","012_my_games.sql","013_reports.sql"].map(f=>fs.readFileSync(D+f,"utf8"));
const S=[
 ["ignores lean", s=>s.replace("o.ranked = p_ranked and o.lean = p_lean and o.taken_at is null","o.ranked = p_ranked and o.taken_at is null")],
 ["writes no lean", s=>s.replace("insert into public.seeks (player_id, table_id, ranked, lean) values (p_player, p_table, p_ranked, p_lean);","insert into public.seeks (player_id, table_id, ranked) values (p_player, p_table, p_ranked);")],
 ["kind switch ignores lean", s=>s.replace("if has_mine and (mine.ranked <> p_ranked or mine.lean <> p_lean) then","if has_mine and mine.ranked <> p_ranked then")],
 ["lean friendly accepted", s=>s.replace("  if p_lean and not p_ranked then raise exception 'seek_step: a lean seek is ranked'; end if;\n","").replace("    alter table public.seeks add constraint seeks_lean_ranked check (not lean or ranked);","    null;")],
 ["4-arg seeks lean", s=>s.replace("as 'select public.seek_step(p_player, p_ranked, false, p_table, p_ttl)'","as 'select public.seek_step(p_player, p_ranked, p_ranked, p_table, p_ttl)'")],
 ["ignores kind", s=>s.replace("o.ranked = p_ranked and o.lean = p_lean and o.taken_at is null","o.lean = p_lean and o.taken_at is null")],
 ["anon may call", s=>s.replace("revoke all on function public.seek_step(text, boolean, boolean, text, integer) from public, anon, authenticated;","grant execute on function public.seek_step(text, boolean, boolean, text, integer) to anon;")],
 ["service may not call", s=>s.replace("grant execute on function public.seek_step(text, boolean, boolean, text, integer) to service_role;","")],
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
