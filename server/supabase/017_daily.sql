-- server/supabase/017_daily.sql — HOW EVERYBODY DID IN THE DAILY CHALLENGE (v9.95). Run after 001..016; safe to run twice.
-- The user's idea and yes, 2027-01-02: "Yes, show how everybody did in the Daily Challenge!"
--
--   * daily                       one row for each phone's first finished game of a day: the day, a number that phone made up for this day alone, won / lost / drew, and the turns.
--                                 No player, no name, no sign-in, no address: nothing here says whose it is, and two days of one phone cannot be told to be one phone's.
--   * daily_facts(day)            {"n", "won", "turns"}: how many have played, how many won, and how many turns a win took on average (null while nobody has won). READ-ONLY.
--   * daily_put(day, key, r, turns)   one row, once (the same key again changes nothing), and the facts with it. {"late": true} for a day that is neither today nor yesterday in
--                                 NEW ZEALAND by the database's own clock (RULING, user, 2026-12-27: a game begun before midnight still counts for its day); {"busy": true} past
--                                 120 in a minute or 50,000 in a day, from everyone: there is nobody to hold a cap against.
-- The phone is believed: nothing is won here and nobody is listed. WHO MAY CALL: the service role alone, as in 001..016.

create table if not exists public.daily (
  day    date not null,
  key    text not null check (key ~ '^[0-9a-f]{32}$'),
  r      text not null check (r in ('w', 'l', 'd')),
  turns  integer not null check (turns between 1 and 999),
  at     timestamptz not null default now(),
  primary key (day, key)
);
create index if not exists daily_at_idx on public.daily (at desc);
alter table public.daily enable row level security; alter table public.daily force row level security;
-- NO "create policy", on purpose
revoke all on public.daily from anon, authenticated;
grant all on public.daily to service_role;

create or replace function public.daily_facts(p_day date)
returns jsonb language sql stable security invoker
set search_path = public
as $$ select jsonb_build_object('n', count(*), 'won', count(*) filter (where r = 'w'), 'turns', round(avg(turns) filter (where r = 'w'))) from public.daily where day = p_day $$;

create or replace function public.daily_put(p_day date, p_key text, p_r text, p_turns integer)
returns jsonb language plpgsql volatile security invoker
set search_path = public
as $$
declare today date := (now() at time zone 'Pacific/Auckland')::date;
begin
  if p_day is null or p_key is null or p_r is null or p_turns is null then raise exception 'daily_put: a day, a key, a result and its turns'; end if;
  if p_day <> today and p_day <> today - 1 then return jsonb_build_object('late', true); end if;
  if not exists (select 1 from public.daily where day = p_day and key = p_key) then
    perform pg_advisory_xact_lock(hashtext('dawnblade-daily'));
    if (select count(*) from public.daily where at > now() - interval '1 minute') >= 120 or (select count(*) from public.daily where day = p_day) >= 50000 then return jsonb_build_object('busy', true); end if;
    insert into public.daily (day, key, r, turns) values (p_day, p_key, p_r, p_turns) on conflict (day, key) do nothing;
  end if;
  return public.daily_facts(p_day);
end;
$$;

revoke all on function public.daily_facts(date) from public, anon, authenticated;
revoke all on function public.daily_put(date, text, text, integer) from public, anon, authenticated;
grant execute on function public.daily_facts(date) to service_role;
grant execute on function public.daily_put(date, text, text, integer) to service_role;
notify pgrst, 'reload schema';

-- SELF-CHECK (leaves no rows: every key it writes begins with 24 zeros, which no phone makes up, and is deleted)
do $$
declare t date := (now() at time zone 'Pacific/Auckland')::date; a jsonb; b jsonb; c jsonb;
begin
  delete from public.daily where key like '000000000000000000000000%';
  a := public.daily_facts(t - 1);
  b := public.daily_put(t - 1, '00000000000000000000000000000001', 'w', 9);
  if b ? 'late' then raise exception 'yesterday is over already'; end if;
  if b ? 'busy' then raise notice 'daily_put is capped right now: the insert path was not exercised';
  else
    if (b->>'n')::int <> (a->>'n')::int + 1 or (b->>'won')::int <> (a->>'won')::int + 1 then raise exception 'a win was not counted: % then %', a, b; end if;
    c := public.daily_put(t - 1, '00000000000000000000000000000001', 'l', 3);
    if c <> b then raise exception 'the same key counted twice: % then %', b, c; end if;
    c := public.daily_put(t - 1, '00000000000000000000000000000002', 'l', 30);
    if (c->>'n')::int <> (b->>'n')::int + 1 or c->>'won' <> b->>'won' or c->>'turns' <> b->>'turns' then raise exception 'a loss was not counted as one: % then %', b, c; end if;
  end if;
  if public.daily_put(t + 1, '00000000000000000000000000000003', 'w', 9) <> '{"late": true}'::jsonb or public.daily_put(t - 2, '00000000000000000000000000000003', 'w', 9) <> '{"late": true}'::jsonb then raise exception 'a day that is not on was counted'; end if;
  begin perform public.daily_put(t, '0000', 'w', 9); raise exception 'zz-not-refused'; exception when others then if sqlerrm = 'zz-not-refused' then raise exception 'a key of another length was stored'; end if; end;
  begin perform public.daily_put(t, '00000000000000000000000000000004', 'x', 9); raise exception 'zz-not-refused'; exception when others then if sqlerrm = 'zz-not-refused' then raise exception 'a result off the list was stored'; end if; end;
  begin perform public.daily_put(t, '00000000000000000000000000000004', 'w', 0); raise exception 'zz-not-refused'; exception when others then if sqlerrm = 'zz-not-refused' then raise exception 'a game of no turns was stored'; end if; end;
  delete from public.daily where key like '000000000000000000000000%';
  if public.daily_facts(t - 1) <> a then raise exception 'the self-check left rows behind'; end if;
  if has_table_privilege('anon', 'public.daily', 'select') or has_table_privilege('anon', 'public.daily', 'insert') or has_table_privilege('authenticated', 'public.daily', 'select') then raise exception 'anon/authenticated can touch daily'; end if;
  if has_function_privilege('anon', 'public.daily_put(date, text, text, integer)', 'execute') or has_function_privilege('authenticated', 'public.daily_facts(date)', 'execute') then raise exception 'anon/authenticated can call the daily functions'; end if;
  if not (select relrowsecurity and relforcerowsecurity from pg_class where oid = 'public.daily'::regclass) then raise exception 'daily is not under forced RLS'; end if;
end $$;
select 'ok' as dawnblade_daily;
