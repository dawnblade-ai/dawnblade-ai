/* tools/sql-sab-016.js — SABOTAGE 016_seasons.sql ON PGLITE: each edit must make the file's own self-check raise. PGLITE_DIR=<scratch with @electric-sql/pglite> node tools/sql-sab-016.js. Offline; NOT part of npm test. */
const path=require("path"),fs=require("fs");
const {PGlite}=require(require.resolve("@electric-sql/pglite",{paths:[process.env.PGLITE_DIR]}));
const D=path.join(__dirname,"..","server","supabase")+path.sep;
const base=fs.readFileSync(D+"016_seasons.sql","utf8");
const pre=["001_tables.sql","002_players.sql","003_names.sql","004_recovery.sql","005_table_cap.sql","006_ratings.sql","007_forfeit.sql","008_ladder.sql","009_seek.sql","010_rating_window.sql","011_seek_wait.sql","012_my_games.sql","013_reports.sql","014_seek_lean.sql","015_clock.sql"].map(f=>fs.readFileSync(D+f,"utf8"));
const S=[
 ["the calendar is London's", s=>s.split("'Pacific/Auckland'").join("'UTC'")],
 ["the reset is whole", s=>s.replace("round((p_rating + public.rating_start()) / 2.0)::integer","public.rating_start()")],
 ["the season never turns", s=>s.replace("  perform public.season_turn(p_p0, cur); perform public.season_turn(p_p1, cur);","")],
 ["the last season's line is lost", s=>s.replace("and r.season < p_season and r.games > 0\n    on conflict","and false\n    on conflict")],
 ["the record is carried over", s=>s.replace("games = 0, wins = 0, losses = 0, draws = 0, season = p_season","season = p_season")],
 ["the ladder shows every season", s=>s.replace("where r.season = cur and r.games >= p_floor","where r.games >= p_floor")],
 ["a player reads as last season left them", s=>s.replace("when r.season < public.season_of(now()) then public.season_soft(r.rating) else","else")],
 ["the past forgets who has not played since", s=>s.replace("  union all\n  select r.season, r.player_id, r.rating, r.games, r.wins, r.losses, r.draws from public.ratings r where r.games > 0;","  ;")],
 ["a result does not say its season", s=>s.replace("else now() end, cur);","else now() end, 0);")],
 ["a finish counts the running season", s=>s.replace("where r.season < public.season_of(now()) and r.games >= p_floor and p.display_name","where r.season <= public.season_of(now()) and r.games >= p_floor and p.display_name")],
 ["a season to come is answered", s=>s.replace("  if p_season > public.season_of(now()) then return null; end if;","")],
 ["anyone may read the standings", s=>s.replace("revoke all on public.standings from anon, authenticated;","grant select on public.standings to anon;")],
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
