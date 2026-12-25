-- server/supabase/015_clock.sql — A GAME MAY END ON THE CLOCK (MULTIPLAYER.md 2.3 and 2.4, step B1). Run after 001..014; safe to run twice.
-- 'clock' is the sixth way to end a ranked game: a seat's own time ran out (it loses), or LAST LIGHT ended it (higher life wins, level is a DRAW).
-- So a draw is no longer exactly a stalemate: a clock game may name a winner or nobody. Everything else is as 007 left it: `result_record` has
-- the SAME body except that list and that one line. No row is changed. RE-RUNNING 006 OR 007 AFTER THIS FILE puts the old body back: run this again.

alter table public.results drop constraint if exists results_how_check;
alter table public.results add constraint results_how_check check (how in ('life', 'concession', 'stalemate', 'forfeit', 'clock'));

-- 006 wrote the draw rule as a check without a name: find it by what it says, once, and put the wider one in its place under a name
do $$
declare c text;
begin
  for c in select conname from pg_constraint where conrelid = 'public.results'::regclass and contype = 'c' and conname <> 'results_draw_check'
             and pg_get_constraintdef(oid) like '%stalemate%' and pg_get_constraintdef(oid) like '%winner IS NULL%' loop
    execute format('alter table public.results drop constraint %I', c);
  end loop;
end $$;
alter table public.results drop constraint if exists results_draw_check;
alter table public.results add constraint results_draw_check check (how = 'clock' or (how = 'stalemate') = (winner is null));

create or replace function public.result_record(p_game text, p_table text, p_p0 text, p_p1 text, p_n0 text, p_n1 text, p_h0 text, p_h1 text,
                                                p_winner integer, p_how text, p_turns integer, p_build text, p_started bigint, p_ended bigint)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare k integer := public.rating_k(); ra integer; rb integer; ea numeric; sa numeric; na integer; nb integer; ex public.results%rowtype;
begin
  if p_game is null or p_game !~ '^[A-Za-z0-9_-]{1,80}$' or p_table is null or p_table !~ '^[A-Za-z0-9_-]{1,32}$' then raise exception 'result_record needs a game id and a table id'; end if;
  if p_p0 is null or p_p1 is null or p_p0 = '' or p_p1 = '' or p_p0 = p_p1 then raise exception 'result_record needs two different players'; end if;
  if p_how is null or p_how not in ('life', 'concession', 'stalemate', 'forfeit', 'clock') then raise exception 'result_record: unknown way to end a game'; end if;
  if p_winner is not null and p_winner not in (0, 1) then raise exception 'result_record: the winner is seat 0, seat 1 or nobody'; end if;
  if p_how <> 'clock' and (p_how = 'stalemate') <> (p_winner is null) then raise exception 'result_record: a draw is a stalemate or a level Last Light'; end if;
  if p_h0 is null or p_h1 is null or p_turns is null or p_turns < 0 then raise exception 'result_record needs both heroes and a turn count'; end if;
  perform pg_advisory_xact_lock(hashtextextended('dawnblade-rating|' || least(p_p0, p_p1), 0));
  perform pg_advisory_xact_lock(hashtextextended('dawnblade-rating|' || greatest(p_p0, p_p1), 0));
  -- recorded already (a replay, a resync, a takeover, a retry): the stored answer, and nothing moves
  select * into ex from public.results where game_id = p_game;
  if found then
    return jsonb_build_object('recorded', false, 'ratings', jsonb_build_array(
      jsonb_build_object('from', ex.rating_0_before, 'to', ex.rating_0_after), jsonb_build_object('from', ex.rating_1_before, 'to', ex.rating_1_after)));
  end if;
  insert into public.ratings (player_id) select id from public.players where id in (p_p0, p_p1) on conflict (player_id) do nothing;
  select rating into ra from public.ratings where player_id = p_p0;
  select rating into rb from public.ratings where player_id = p_p1;
  if ra is null or rb is null then raise exception 'result_record: a player is unknown'; end if;
  sa := case when p_winner is null then 0.5 when p_winner = 0 then 1 else 0 end;
  ea := 1 / (1 + power(10::numeric, (rb - ra)::numeric / 400));
  na := round(ra + k * (sa - ea));
  nb := round(rb + k * ((1 - sa) - (1 - ea)));
  update public.ratings set rating = na, games = games + 1, updated_at = now(),
         wins = wins + (case when p_winner = 0 then 1 else 0 end), losses = losses + (case when p_winner = 1 then 1 else 0 end), draws = draws + (case when p_winner is null then 1 else 0 end)
   where player_id = p_p0;
  update public.ratings set rating = nb, games = games + 1, updated_at = now(),
         wins = wins + (case when p_winner = 1 then 1 else 0 end), losses = losses + (case when p_winner = 0 then 1 else 0 end), draws = draws + (case when p_winner is null then 1 else 0 end)
   where player_id = p_p1;
  insert into public.results (game_id, table_id, player_0, player_1, name_0, name_1, hero_0, hero_1, winner, how, turns, build,
                              rating_0_before, rating_0_after, rating_1_before, rating_1_after, started_at, ended_at)
  values (p_game, p_table, p_p0, p_p1, p_n0, p_n1, p_h0, p_h1, p_winner, p_how, p_turns, p_build, ra, na, rb, nb,
          case when coalesce(p_started, 0) > 0 then to_timestamp(p_started / 1000.0) end, case when coalesce(p_ended, 0) > 0 then to_timestamp(p_ended / 1000.0) else now() end);
  return jsonb_build_object('recorded', true, 'ratings', jsonb_build_array(jsonb_build_object('from', ra, 'to', na), jsonb_build_object('from', rb, 'to', nb)));
end;
$$;

revoke all on function public.result_record(text, text, text, text, text, text, text, text, integer, text, integer, text, bigint, bigint) from public, anon, authenticated;
grant execute on function public.result_record(text, text, text, text, text, text, text, text, integer, text, integer, text, bigint, bigint) to service_role;
notify pgrst, 'reload schema';

-- ---- self-check (idempotent; leaves nothing behind; raises an error naming what is wrong, or ends with one row, 'ok') ----
do $$
declare a text; b text; r jsonb; x record;
begin
  if has_function_privilege('anon', 'public.result_record(text,text,text,text,text,text,text,text,integer,text,integer,text,bigint,bigint)', 'execute') then raise exception 'anon may record results'; end if;
  delete from public.results where game_id like 'zz-ck-%';
  delete from public.players where id in (select player_id from public.identities where subject like 'zz-ckcheck%');
  select player_id into a from public.identity_resolve('selfcheck', 'zz-ckcheck-a', null);
  select player_id into b from public.identity_resolve('selfcheck', 'zz-ckcheck-b', null);
  r := public.result_record('zz-ck-1', 'ZZCK', a, b, null, null, 'kayo', 'dash', 0, 'clock', 12, 'test', 0, 0);
  if r <> '{"recorded": true, "ratings": [{"from": 1200, "to": 1216}, {"from": 1200, "to": 1184}]}'::jsonb then raise exception 'a clock win answered %', r; end if;
  r := public.result_record('zz-ck-2', 'ZZCK', a, b, null, null, 'kayo', 'dash', null, 'clock', 12, 'test', 0, 0);
  if r->>'recorded' <> 'true' then raise exception 'a level Last Light was not recorded'; end if;
  select draws into x from public.ratings where player_id = a;
  if x.draws <> 1 then raise exception 'a level Last Light counts as a draw, not %', x.draws; end if;
  -- the old rule still stands for every other ending
  begin perform public.result_record('zz-ck-x', 'ZZCK', a, b, null, null, 'k', 'k', null, 'life', 1, null, 0, 0); raise exception 'a win on life with no winner was accepted';
  exception when raise_exception then if sqlerrm like 'a win on life%' then raise; end if; end;
  begin perform public.result_record('zz-ck-y', 'ZZCK', a, b, null, null, 'k', 'k', 0, 'stalemate', 1, null, 0, 0); raise exception 'a stalemate with a winner was accepted';
  exception when raise_exception then if sqlerrm like 'a stalemate with%' then raise; end if; end;
  if exists (select 1 from public.results where game_id in ('zz-ck-x', 'zz-ck-y')) then raise exception 'a refused result was stored'; end if;
  begin insert into public.results (game_id, table_id, player_0, player_1, hero_0, hero_1, winner, how, turns, rating_0_before, rating_0_after, rating_1_before, rating_1_after, ended_at)
    values ('zz-ck-z', 'ZZCK', a, b, 'k', 'k', null, 'forfeit', 1, 1200, 1200, 1200, 1200, now()); raise exception 'the table took a forfeit with no winner';
  exception when check_violation then null; end;
  delete from public.results where game_id like 'zz-ck-%';
  delete from public.players where id in (select player_id from public.identities where subject like 'zz-ckcheck%');
end $$;
select 'ok' as dawnblade_clock;
