-- server/supabase/016_seasons.sql — SEASONS (B9, docs/MULTIPLAYER.md 4.4). Run after 001..015; safe to run twice.
-- NOT RUN ON THE PROJECT. It waits for the user's own yes: it changes what a rating means for every player. Proven on PGlite (tools/sql-pglite.js, twice; tools/sql-sab-016.js).
--
-- THE RULE. A season is a calendar quarter in NEW ZEALAND (RULING, user, 2026-12-27; held against engine/nz.js by tools/sql-pglite.js; the page is TOLD a season's moments and never works them out), read at the
-- database's own moment, so no phone's clock and no job at midnight has a say. A player's FIRST RECORDED GAME of a season closes their last one: the old line goes to `standings`
-- as it stands, the new rating is HALFWAY between the old one and 1200, and the record starts again at nothing. However many seasons somebody was away, it is halfway once.
-- Until that game they are read as they would sit down (`rating_get`: the halved rating, no games), and nothing is written by reading.
-- SEASON 0 is everything before the launch: `season_first()` names the quarter that is Season 1, and whatever was recorded before this file ran is stamped 0.
--
-- WHAT IT ADDS: ratings.season, results.season, the table `standings`, season_of / season_span / season_soft / season_turn / season_ladder / season_finishes, and it REPLACES, with
-- the same signatures: rating_get (006), result_record (015), ladder_get (012), seek_step (014). The function deployed before it goes on working: an answer only gains keys.
-- WHO MAY CALL: the service role alone, as in 001..015.

-- Season 1 is this quarter: year * 4 + quarter - 1. ONE number to look at on the day of the launch
create or replace function public.season_first() returns integer language sql immutable as 'select 2027 * 4 + 0';

create or replace function public.season_of(p_at timestamptz)
returns integer language sql immutable
set search_path = public
as $$ select greatest(0, extract(year from p_at at time zone 'Pacific/Auckland')::integer * 4 + extract(quarter from p_at at time zone 'Pacific/Auckland')::integer - 1 - public.season_first() + 1) $$;

-- season_span(n) -> {"n", "from", "to"} in milliseconds since 1970: `from` is its first moment, `to` the first moment of the next one; Season 0 has no beginning (null)
create or replace function public.season_span(p_n integer)
returns jsonb language sql stable
set search_path = public
as $$
  select jsonb_build_object('n', p_n,
    'from', case when p_n < 1 then null else (extract(epoch from make_timestamptz((k - 1) / 4, ((k - 1) % 4) * 3 + 1, 1, 0, 0, 0, 'Pacific/Auckland')) * 1000)::bigint end,
    'to', (extract(epoch from make_timestamptz(k / 4, (k % 4) * 3 + 1, 1, 0, 0, 0, 'Pacific/Auckland')) * 1000)::bigint)
    from (select public.season_first() + p_n as k) x
$$;

create or replace function public.season_soft(p_rating integer) returns integer language sql immutable
set search_path = public
as 'select round((p_rating + public.rating_start()) / 2.0)::integer';

alter table public.ratings add column if not exists season integer not null default 0 check (season >= 0);
alter table public.results add column if not exists season integer not null default 0 check (season >= 0);
create index if not exists ratings_season_idx on public.ratings (season, rating desc, games desc);

-- how a season ended for whoever has begun a later one; a line nobody has touched since still stands in `ratings`. season_ladder reads the two together
create table if not exists public.standings (
  season     integer not null check (season >= 0),
  player_id  text not null references public.players (id) on delete cascade,
  rating     integer not null check (rating between 0 and 100000),
  games      integer not null check (games > 0),
  wins       integer not null check (wins >= 0),
  losses     integer not null check (losses >= 0),
  draws      integer not null check (draws >= 0),
  primary key (season, player_id),
  check (games = wins + losses + draws)
);
create index if not exists standings_order_idx on public.standings (season, rating desc, games desc);
create index if not exists standings_player_idx on public.standings (player_id);
alter table public.standings enable row level security; alter table public.standings force row level security;
-- NO "create policy", on purpose
revoke all on public.standings from anon, authenticated;
grant all on public.standings to service_role;

-- rating_get (006): the rating and the record of THIS season; before their first game of it a player reads as they would sit down
create or replace function public.rating_get(p_player text)
returns table (rating integer, games integer, wins integer, losses integer, draws integer)
language sql
stable
security invoker
set search_path = public
as $$
  select case when r.player_id is null then public.rating_start() when r.season < public.season_of(now()) then public.season_soft(r.rating) else r.rating end,
         case when r.season = public.season_of(now()) then r.games else 0 end, case when r.season = public.season_of(now()) then r.wins else 0 end,
         case when r.season = public.season_of(now()) then r.losses else 0 end, case when r.season = public.season_of(now()) then r.draws else 0 end
    from (select 1) one left join public.ratings r on r.player_id = p_player
$$;

-- the last season's line is kept and the new one begins; called by result_record alone, under that player's lock
create or replace function public.season_turn(p_player text, p_season integer)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  insert into public.standings (season, player_id, rating, games, wins, losses, draws)
    select r.season, r.player_id, r.rating, r.games, r.wins, r.losses, r.draws from public.ratings r where r.player_id = p_player and r.season < p_season and r.games > 0
    on conflict (season, player_id) do nothing;
  update public.ratings set rating = public.season_soft(rating), games = 0, wins = 0, losses = 0, draws = 0, season = p_season, updated_at = now() where player_id = p_player and season < p_season;
end;
$$;

-- every line of a season that is over, whoever has played since or not
create or replace view public.season_lines with (security_invoker = true) as
  select s.season, s.player_id, s.rating, s.games, s.wins, s.losses, s.draws from public.standings s
  union all
  select r.season, r.player_id, r.rating, r.games, r.wins, r.losses, r.draws from public.ratings r where r.games > 0;
revoke all on public.season_lines from anon, authenticated;
grant select on public.season_lines to service_role;

-- season_ladder(n, floor, limit) -> {"season": {n, from, to}, "ladder": [the rows of ladder_get]}, or null for a season that has not begun: the standings of any season, over or running, in ladder_get's order and by its rule of who is listed
create or replace function public.season_ladder(p_season integer, p_floor integer, p_limit integer)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public
as $$
declare lad jsonb;
begin
  if p_season is null or p_season < 0 then raise exception 'season_ladder: a season is a number from 0'; end if;
  if p_season > public.season_of(now()) then return null; end if;                    -- it has not begun
  if p_floor is null or p_floor < 1 or p_floor > 1000 then raise exception 'season_ladder: the floor is 1 to 1000'; end if;
  if p_limit is null or p_limit < 1 or p_limit > 100 then raise exception 'season_ladder: the list is 1 to 100 long'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('rank', t.rk, 'name', t.display_name, 'rating', t.rating, 'games', t.games, 'wins', t.wins, 'losses', t.losses, 'draws', t.draws) order by t.rk), '[]'::jsonb)
    into lad
    from (select row_number() over (order by r.rating desc, r.games desc, p.name_fold collate "C") as rk, p.display_name, r.rating, r.games, r.wins, r.losses, r.draws
            from public.season_lines r join public.players p on p.id = r.player_id
           where r.season = p_season and r.games >= p_floor and p.display_name is not null and p.name_fold is not null
             and exists (select 1 from public.identities i where i.player_id = p.id)
           order by r.rating desc, r.games desc, p.name_fold collate "C"
           limit p_limit) t;
  return jsonb_build_object('season', public.season_span(p_season), 'ladder', lad);
end;
$$;

-- season_finishes(player, floor) -> [{"n": season, "rank": 1..3}, ...], newest first: where this player stood among the first three of a season that is over
create or replace function public.season_finishes(p_player text, p_floor integer)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object('n', t.season, 'rank', t.rk) order by t.season desc), '[]'::jsonb)
    from (select r.season, r.player_id, row_number() over (partition by r.season order by r.rating desc, r.games desc, p.name_fold collate "C") as rk
            from public.season_lines r join public.players p on p.id = r.player_id
           where r.season < public.season_of(now()) and r.games >= p_floor and p.display_name is not null and p.name_fold is not null
             and exists (select 1 from public.season_lines m where m.player_id = p_player and m.season = r.season)
             and exists (select 1 from public.identities i where i.player_id = p.id)) t
   where t.player_id = p_player and t.rk <= 3
$$;

-- ladder_get (012, the same text): this season's lines only, the caller's own as rating_get reads it, and two keys more: "season" {n, from, to}, and "finishes" in the caller's line
create or replace function public.ladder_get(p_floor integer, p_limit integer, p_recent integer, p_player text default null)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public
as $$
declare lad jsonb; rec jsonb; ans jsonb; me record; mine_name text; mine_fold text; listed boolean := false; ahead bigint; rk integer; mine jsonb; cur integer := public.season_of(now());
begin
  if p_floor is null or p_floor < 1 or p_floor > 1000 then raise exception 'ladder_get: the floor is 1 to 1000'; end if;
  if p_limit is null or p_limit < 1 or p_limit > 100 then raise exception 'ladder_get: the list is 1 to 100 long'; end if;
  if p_recent is null or p_recent < 0 or p_recent > 50 then raise exception 'ladder_get: recent results are 0 to 50'; end if;

  select coalesce(jsonb_agg(jsonb_build_object('rank', t.rk, 'name', t.display_name, 'rating', t.rating, 'games', t.games, 'wins', t.wins, 'losses', t.losses, 'draws', t.draws) order by t.rk), '[]'::jsonb)
    into lad
    from (select row_number() over (order by r.rating desc, r.games desc, p.name_fold collate "C") as rk, p.display_name, r.rating, r.games, r.wins, r.losses, r.draws
            from public.ratings r join public.players p on p.id = r.player_id
           where r.season = cur and r.games >= p_floor and p.display_name is not null and p.name_fold is not null
             and exists (select 1 from public.identities i where i.player_id = p.id)
           order by r.rating desc, r.games desc, p.name_fold collate "C"
           limit p_limit) t;

  select coalesce(jsonb_agg(jsonb_build_object('names', jsonb_build_array(x.name_0, x.name_1), 'heroes', jsonb_build_array(x.hero_0, x.hero_1), 'winner', x.winner, 'how', x.how,
                                               'at', (extract(epoch from x.ended_at) * 1000)::bigint) order by x.ended_at desc, x.game_id desc), '[]'::jsonb)
    into rec
    from (select * from public.results order by ended_at desc, game_id desc limit p_recent) x;

  ans := jsonb_build_object('ladder', lad, 'recent', rec, 'season', public.season_span(cur));

  if p_player is not null then
    select pl.display_name, pl.name_fold into mine_name, mine_fold from public.players pl where pl.id = p_player;
    if found then
      select * into me from public.rating_get(p_player);
      listed := me.games >= p_floor and mine_name is not null and mine_fold is not null and exists (select 1 from public.identities i where i.player_id = p_player);
      if listed then
        select count(*) into ahead from public.ratings r2 join public.players p2 on p2.id = r2.player_id
         where r2.season = cur and r2.games >= p_floor and p2.display_name is not null and p2.name_fold is not null and exists (select 1 from public.identities i2 where i2.player_id = p2.id)
           and (r2.rating > me.rating or (r2.rating = me.rating and (r2.games > me.games or (r2.games = me.games and p2.name_fold collate "C" < mine_fold collate "C"))));
        rk := ahead + 1;
      end if;
      ans := ans || jsonb_build_object('you', jsonb_build_object('name', mine_name, 'rating', me.rating, 'games', me.games, 'wins', me.wins, 'losses', me.losses, 'draws', me.draws,
                                                                'listed', listed, 'rank', rk, 'finishes', public.season_finishes(p_player, p_floor)));

      -- 012: a NAMED caller's own last ranked games (a nameless caller gets no `mine` key at all: the page shows nothing new)
      if mine_name is not null then
        select coalesce(jsonb_agg(jsonb_build_object('hero', g.hero, 'foeHero', g.foe_hero, 'foe', g.foe, 'result', g.result, 'how', g.how, 'change', g.change, 'at', (extract(epoch from g.ended_at) * 1000)::bigint)
                                  order by g.ended_at desc, g.game_id desc), '[]'::jsonb)
          into mine
          from (select * from (
                  select x.game_id, x.ended_at, x.hero_0 as hero, x.hero_1 as foe_hero, x.name_1 as foe, x.how, x.rating_0_after - x.rating_0_before as change,
                         case when x.winner is null then 'drew' when x.winner = 0 then 'won' else 'lost' end as result
                    from public.results x where x.player_0 = p_player
                  union all
                  select x.game_id, x.ended_at, x.hero_1, x.hero_0, x.name_0, x.how, x.rating_1_after - x.rating_1_before,
                         case when x.winner is null then 'drew' when x.winner = 1 then 'won' else 'lost' end
                    from public.results x where x.player_1 = p_player) u
                 order by u.ended_at desc, u.game_id desc limit 10) g;
        ans := ans || jsonb_build_object('mine', mine);
      end if;
    end if;
  end if;
  return ans;
end;
$$;

-- result_record (015, the same text): the season turns first, under both locks, and the result says its season
create or replace function public.result_record(p_game text, p_table text, p_p0 text, p_p1 text, p_n0 text, p_n1 text, p_h0 text, p_h1 text,
                                                p_winner integer, p_how text, p_turns integer, p_build text, p_started bigint, p_ended bigint)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare k integer := public.rating_k(); ra integer; rb integer; ea numeric; sa numeric; na integer; nb integer; ex public.results%rowtype; cur integer := public.season_of(now());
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
  insert into public.ratings (player_id, season) select id, cur from public.players where id in (p_p0, p_p1) on conflict (player_id) do nothing;
  perform public.season_turn(p_p0, cur); perform public.season_turn(p_p1, cur);   -- under both locks: the first game of a season closes the last one for this player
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
                              rating_0_before, rating_0_after, rating_1_before, rating_1_after, started_at, ended_at, season)
  values (p_game, p_table, p_p0, p_p1, p_n0, p_n1, p_h0, p_h1, p_winner, p_how, p_turns, p_build, ra, na, rb, nb,
          case when coalesce(p_started, 0) > 0 then to_timestamp(p_started / 1000.0) end, case when coalesce(p_ended, 0) > 0 then to_timestamp(p_ended / 1000.0) else now() end, cur);
  return jsonb_build_object('recorded', true, 'ratings', jsonb_build_array(jsonb_build_object('from', ra, 'to', na), jsonb_build_object('from', rb, 'to', nb)));
end;
$$;

-- seek_step (014, the same text): two ranked seekers are compared by the rating they would sit down with
create or replace function public.seek_step(p_player text, p_ranked boolean, p_lean boolean, p_table text, p_ttl integer)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare mine public.seeks%rowtype; other public.seeks%rowtype; has_mine boolean; dropped text := null; my_rating integer; my_wait double precision := 0;
begin
  if p_player is null or p_player = '' or p_ranked is null or p_lean is null or p_ttl is null or p_ttl < 5 or p_ttl > 3600 then raise exception 'seek_step needs a player, a kind and a ttl of 5..3600 s'; end if;
  if p_lean and not p_ranked then raise exception 'seek_step: a lean seek is ranked'; end if;
  if p_table is not null and p_table !~ '^[A-Za-z0-9_-]{1,32}$' then raise exception 'seek_step: a table code is 1..32 of A-Za-z0-9_-'; end if;
  perform pg_advisory_xact_lock(hashtextextended('dawnblade-seek', 0));
  delete from public.seeks where seen_at < now() - make_interval(secs => p_ttl);
  select * into mine from public.seeks where player_id = p_player;
  has_mine := found;
  if has_mine and mine.taken_at is not null then
    if mine.table_id is distinct from p_table and p_table is not null then dropped := p_table; end if;
    return jsonb_build_object('state', 'taken', 'table', mine.table_id) || case when dropped is null then '{}'::jsonb else jsonb_build_object('drop', dropped) end;
  end if;
  if has_mine and (mine.ranked <> p_ranked or mine.lean <> p_lean) then
    delete from public.seeks where player_id = p_player;
    dropped := mine.table_id; has_mine := false;
  end if;
  if p_ranked then
    my_rating := (select g.rating from public.rating_get(p_player) g);
    if has_mine then my_wait := extract(epoch from (now() - mine.created_at)); end if;
  end if;
  select o.* into other from public.seeks o
   where o.player_id <> p_player and o.ranked = p_ranked and o.lean = p_lean and o.taken_at is null
     and (not p_ranked or abs((select g.rating from public.rating_get(o.player_id) g) - my_rating)
          <= public.seek_window(greatest(my_wait, extract(epoch from (now() - o.created_at)))))
   order by o.created_at, o.player_id collate "C" limit 1;
  if found then
    update public.seeks set taken_at = now(), seen_at = now() where player_id = other.player_id;
    if has_mine then delete from public.seeks where player_id = p_player; dropped := mine.table_id; end if;
    if dropped is null and p_table is not null then dropped := p_table; end if;
    return jsonb_build_object('state', 'matched', 'table', other.table_id) || case when dropped is null then '{}'::jsonb else jsonb_build_object('drop', dropped) end;
  end if;
  if has_mine then
    update public.seeks set seen_at = now() where player_id = p_player;
    if p_table is not null and p_table <> mine.table_id then dropped := coalesce(dropped, p_table); end if;
    return jsonb_build_object('state', 'waiting', 'table', mine.table_id) || case when dropped is null then '{}'::jsonb else jsonb_build_object('drop', dropped) end;
  end if;
  if p_table is not null then
    insert into public.seeks (player_id, table_id, ranked, lean) values (p_player, p_table, p_ranked, p_lean);
    return jsonb_build_object('state', 'waiting', 'table', p_table) || case when dropped is null then '{}'::jsonb else jsonb_build_object('drop', dropped) end;
  end if;
  return jsonb_build_object('state', 'none') || case when dropped is null then '{}'::jsonb else jsonb_build_object('drop', dropped) end;
end;
$$;

do $$ declare f text; begin
  foreach f in array array['public.season_first()', 'public.season_of(timestamptz)', 'public.season_span(integer)', 'public.season_soft(integer)', 'public.season_turn(text,integer)', 'public.season_ladder(integer,integer,integer)',
      'public.season_finishes(text,integer)', 'public.rating_get(text)', 'public.ladder_get(integer,integer,integer,text)', 'public.seek_step(text,boolean,boolean,text,integer)',
      'public.result_record(text,text,text,text,text,text,text,text,integer,text,integer,text,bigint,bigint)'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated'; execute 'grant execute on function ' || f || ' to service_role';
  end loop;
end $$;
notify pgrst, 'reload schema';

-- ---- self-check (idempotent; leaves nothing behind; raises an error naming what is wrong, or ends with one row, 'ok') ----
-- It runs on a project that holds real players: it ages only its own "zz-sea" players' rows, and asks about them by name.
do $$
declare a text; b text; c text; d text; r jsonb; g record; cur integer := public.season_of(now()); f text; nm text[]; keep text; n integer;
begin
  foreach f in array array['public.season_turn(text,integer)', 'public.season_ladder(integer,integer,integer)', 'public.season_finishes(text,integer)', 'public.season_of(timestamptz)', 'public.season_span(integer)'] loop
    if has_function_privilege('anon', f, 'execute') or has_function_privilege('authenticated', f, 'execute') then raise exception 'anon or authenticated may call %', f; end if;
    if not has_function_privilege('service_role', f, 'execute') then raise exception 'service_role may not call %', f; end if;
  end loop;
  if has_table_privilege('anon', 'public.standings', 'select') or has_table_privilege('authenticated', 'public.standings', 'select') or has_table_privilege('anon', 'public.season_lines', 'select')
     or not (select relrowsecurity and relforcerowsecurity from pg_class where oid = 'public.standings'::regclass) then raise exception 'the standings are not closed to the public key'; end if;

  -- THE CALENDAR IS NEW ZEALAND'S: the last moment of a quarter there is another day in London, and summer time is counted
  if public.season_of('2026-12-31 10:59:59+00') <> 0 or public.season_of('2026-12-31 11:00:00+00') <> 1 then raise exception 'Season 1 does not begin at midnight in New Zealand'; end if;
  if public.season_of('2027-03-31 10:59:59+00') <> 1 or public.season_of('2027-03-31 11:00:00+00') <> 2 or public.season_of('2027-06-30 12:00:00+00') <> 3 or public.season_of('2027-12-31 11:00:00+00') <> 5
     or public.season_of('2020-01-01 00:00:00+00') <> 0 then raise exception 'the quarters are not New Zealand''s'; end if;
  if public.season_span(1) <> jsonb_build_object('n', 1, 'from', (extract(epoch from timestamptz '2026-12-31 11:00:00+00') * 1000)::bigint, 'to', (extract(epoch from timestamptz '2027-03-31 11:00:00+00') * 1000)::bigint)
     then raise exception 'Season 1 spans %', public.season_span(1); end if;
  if (public.season_span(0)->'from') <> 'null'::jsonb or (public.season_span(0)->>'to')::bigint <> (public.season_span(1)->>'from')::bigint or (public.season_span(4)->>'to')::bigint <> (public.season_span(5)->>'from')::bigint
     then raise exception 'the seasons do not lie end to end'; end if;
  if public.season_soft(1400) <> 1300 or public.season_soft(1000) <> 1100 or public.season_soft(1200) <> 1200 or public.season_soft(1201) <> 1201 then raise exception 'the soft reset is not halfway to 1200'; end if;

  delete from public.results where game_id like 'zz-sea-%';
  delete from public.players where id in (select player_id from public.identities where subject like 'zz-seacheck%');
  select player_id into a from public.identity_resolve('selfcheck', 'zz-seacheck-a', null);
  select player_id into b from public.identity_resolve('selfcheck', 'zz-seacheck-b', null);
  select player_id into c from public.identity_resolve('selfcheck', 'zz-seacheck-c', null);
  select player_id into d from public.identity_resolve('selfcheck', 'zz-seacheck-d', null);
  if public.player_rename(a, 'Zz Sea Aye', 'zzseaaye') <> 'ok' or public.player_rename(b, 'Zz Sea Bee', 'zzseabee') <> 'ok' or public.player_rename(c, 'Zz Sea Cee', 'zzseacee') <> 'ok' then raise exception 'could not name the check players'; end if;

  if cur > 0 then
    -- LAST SEASON'S LINES: far above every real rating, so the check players are its first three
    insert into public.ratings (player_id, rating, games, wins, losses, draws, season) values (a, 90400, 9, 7, 2, 0, cur - 1), (b, 90300, 8, 5, 3, 0, cur - 1), (c, 90200, 7, 4, 3, 0, cur - 1);
    select * into g from public.rating_get(a); if g.rating <> 45800 or g.games <> 0 or g.wins <> 0 then raise exception 'before the first game of a season a player reads as %', g; end if;
    select * into g from public.rating_get(d); if g.rating <> 1200 or g.games <> 0 then raise exception 'an unrated player reads as %', g; end if;
    r := public.ladder_get(3, 100, 0, a);
    if exists (select 1 from jsonb_array_elements(r->'ladder') x where x->>'name' like 'Zz Sea %') then raise exception 'last season''s lines are on this season''s ladder'; end if;
    if (r->'season'->>'n')::int <> cur or (r->'you'->>'rating')::int <> 45800 or (r->'you'->>'listed') <> 'false' or r->'you'->'finishes'->0 <> jsonb_build_object('n', cur - 1, 'rank', 1) then raise exception 'the caller reads %', r->'you'; end if;
    keep := public.season_ladder(cur - 1, 3, 100)::text;
    -- reading writes nothing
    if exists (select 1 from public.standings where player_id in (a, b, c, d)) or (select season from public.ratings where player_id = a) <> cur - 1 then raise exception 'reading turned the season'; end if;

    -- THE FIRST GAME turns it for the two who play, and for nobody else
    r := public.result_record('zz-sea-1', 'ZZSEA', a, d, null, null, 'kayo', 'dash', 0, 'life', 7, 'test', 0, 0);
    if (r->'ratings'->0->>'from')::int <> 45800 or (r->'ratings'->1->>'from')::int <> 1200 then raise exception 'the first game of the season went from %', r; end if;
    if (select season from public.results where game_id = 'zz-sea-1') <> cur then raise exception 'the result does not say its season'; end if;
    select * into g from public.standings where player_id = a; if g.season <> cur - 1 or g.rating <> 90400 or g.games <> 9 or g.wins <> 7 or g.losses <> 2 then raise exception 'the last season was kept as %', g; end if;
    if exists (select 1 from public.standings where player_id in (b, c, d)) then raise exception 'a line was closed for somebody who has not played'; end if;
    select * into g from public.rating_get(a); if g.games <> 1 or g.wins <> 1 or g.rating < 45800 then raise exception 'the new line reads %', g; end if;
    select * into g from public.rating_get(d); if g.games <> 1 or g.losses <> 1 then raise exception 'a new player''s line reads %', g; end if;
    -- a second game moves on from there, and a replay moves nothing
    r := public.result_record('zz-sea-2', 'ZZSEA', a, d, null, null, 'kayo', 'dash', null, 'stalemate', 7, 'test', 0, 0);
    if (select games from public.ratings where player_id = a) <> 2 or (select count(*) from public.standings where player_id = a) <> 1 then raise exception 'the season turned twice'; end if;
    -- THE PAST STANDS STILL: the same list, letter for letter, now that one of them has a new season
    if public.season_ladder(cur - 1, 3, 100)::text <> keep then raise exception 'the past season''s standings changed when a player began the next one'; end if;
    select array_agg(x->>'name' order by (x->>'rank')::int) into nm from jsonb_array_elements(public.season_ladder(cur - 1, 3, 100)->'ladder') x where x->>'name' like 'Zz Sea %';
    if nm is distinct from array['Zz Sea Aye', 'Zz Sea Bee', 'Zz Sea Cee'] then raise exception 'last season reads %', nm; end if;
    if public.season_finishes(b, 3)->0 <> jsonb_build_object('n', cur - 1, 'rank', 2) or public.season_finishes(c, 3)->0 <> jsonb_build_object('n', cur - 1, 'rank', 3) or public.season_finishes(d, 3) <> '[]'::jsonb
       then raise exception 'the finishes read % % %', public.season_finishes(b, 3), public.season_finishes(c, 3), public.season_finishes(d, 3); end if;
    if exists (select 1 from jsonb_array_elements(public.season_finishes(a, 1)) x where (x->>'n')::int >= cur) then raise exception 'a season that is still running is a finish: %', public.season_finishes(a, 1); end if;
    -- two seasons away is one halving
    if cur > 1 then
      update public.ratings set season = cur - 2 where player_id = b; r := public.result_record('zz-sea-3', 'ZZSEA', b, d, null, null, 'kayo', 'dash', 0, 'life', 7, 'test', 0, 0);
      if (r->'ratings'->0->>'from')::int <> 45750 then raise exception 'two seasons away went from %', r; end if;
    end if;
  else
    -- before the launch there is one season and nothing turns
    r := public.result_record('zz-sea-0', 'ZZSEA', a, d, null, null, 'kayo', 'dash', 0, 'life', 7, 'test', 0, 0);
    if r->'ratings'->0 <> '{"from": 1200, "to": 1216}'::jsonb or exists (select 1 from public.standings where player_id in (a, d)) then raise exception 'Season 0 turned: %', r; end if;
  end if;
  if public.season_ladder(cur + 1, 3, 10) is not null then raise exception 'a season to come was answered'; end if;
  if position(a in public.season_ladder(cur, 1, 100)::text) > 0 or position(a in public.season_ladder(greatest(cur - 1, 0), 1, 100)::text) > 0 then raise exception 'the standings hold a player id'; end if;

  delete from public.results where game_id like 'zz-sea-%';
  delete from public.players where id in (select player_id from public.identities where subject like 'zz-seacheck%');
  select count(*) into n from public.standings where player_id in (a, b, c, d); if n <> 0 then raise exception 'the self-check left standings behind'; end if;
end $$;
select 'ok' as dawnblade_seasons;
