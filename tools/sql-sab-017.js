/* tools/sql-sab-017.js — SABOTAGE 017_daily.sql ON PGLITE: each edit must make the file's own self-check raise. PGLITE_DIR=<scratch with @electric-sql/pglite> node tools/sql-sab-017.js. Offline; NOT part of npm test. */
const path=require("path"),fs=require("fs");
const {PGlite}=require(require.resolve("@electric-sql/pglite",{paths:[process.env.PGLITE_DIR]}));
const base=fs.readFileSync(path.join(__dirname,"..","server","supabase","017_daily.sql"),"utf8");   /* it stands on no other file */
const S=[
 ["every day is on", s=>s.replace("  if p_day <> today and p_day <> today - 1 then return jsonb_build_object('late', true); end if;\n","")],
 ["yesterday is over", s=>s.replace("if p_day <> today and p_day <> today - 1 then","if p_day <> today then")],
 ["a key counts again", s=>s.replace("  primary key (day, key)\n","  x bigint generated always as identity primary key\n").replace("if not exists (select 1 from public.daily where day = p_day and key = p_key) then","if true then").replace(" on conflict (day, key) do nothing","")],
 ["the last word stands", s=>s.replace("if not exists (select 1 from public.daily where day = p_day and key = p_key) then","if true then").replace("on conflict (day, key) do nothing","on conflict (day, key) do update set r = excluded.r, turns = excluded.turns")],
 ["a loss is a win", s=>s.replace("count(*) filter (where r = 'w')","count(*)")],
 ["a loss counts for the turns of a win", s=>s.replace("round(avg(turns) filter (where r = 'w'))","round(avg(turns))")],
 ["any key", s=>s.replace(" check (key ~ '^[0-9a-f]{32}$')","")],
 ["any result", s=>s.replace(" check (r in ('w', 'l', 'd'))","")],
 ["a game of no turns", s=>s.replace("check (turns between 1 and 999)","check (turns between 0 and 999)")],
 ["anyone may read it", s=>s.replace("revoke all on public.daily from anon, authenticated;","grant select on public.daily to anon;")],
 ["anyone may write it", s=>s.replace("revoke all on function public.daily_put(date, text, text, integer) from public, anon, authenticated;","")],
 ["no row security", s=>s.replace(" alter table public.daily force row level security;","")],
];
(async()=>{let miss=0;
 for(const [name,f] of S){
  const sql=f(base); if(sql===base){console.log("SABOTAGE DID NOT APPLY:",name);miss++;continue;}
  const db=new PGlite(); await db.exec("create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;");
  try{const r=await db.exec(sql); console.log("NOT CAUGHT:",name,JSON.stringify(r[r.length-1].rows[0]));miss++;}
  catch(e){console.log("caught:",name,"-",e.message.slice(0,110));}
  await db.close();
 }
 console.log("sabotages:",S.length,"uncaught/unapplied:",miss);process.exit(miss?1:0);
})();
