-- server/supabase/013_reports.sql — JUDGE!! INTO THE JUDGE'S INBOX (v7.26). Run after 001..012; safe to run twice.
--
-- The page's JUDGE!! button used to download a JSON file the player had to send somewhere. Now the function `table` takes {op:"report"}
-- (server/referee.js opReport) and stores the report HERE, one row per report, and the page shows the player the row's reference ("J<id>").
--   * reports            one row per report: the summary columns the operator filters on, the whole report (engine/report.js) in `body`,
--                        and the operator's own triage (`status`, `triage`). Nothing in a row is a secret of a game in progress that the
--                        reporter could not already see on their own board (a report from a networked seat is that seat's own state).
--   * report_put(p_row)  -> {"id": n} | {"busy": true} (more than 120 reports in the last hour, from everyone) | {"full": true} (5000 reports
--                        not yet closed). Validates every column itself: the SQL is the real boundary, since anyone can POST to the function.
--   * report_mark(id, status, triage)  the operator's triage, from tools/reports.js through the Management API (never the page).
-- Nothing here is readable or callable by anon / authenticated (RLS forced, grants revoked, as 009/011); the function (service_role) only
-- INSERTS through report_put and never reads a report back. The operator reads them with tools/reports.js (the Management API's SQL endpoint).

create table if not exists public.reports (
  id        bigint generated always as identity primary key,
  at        timestamptz not null default now(),
  note      text not null default '' check (length(note) <= 2000),
  kind      text check (kind is null or kind in ('rules', 'ai', 'screen', 'other')),
  app_ver   text check (app_ver is null or length(app_ver) <= 16),
  data_ver  text check (data_ver is null or length(data_ver) <= 32),
  source    text check (source is null or length(source) <= 16),
  hero      text check (hero is null or length(hero) <= 24),
  turn      integer check (turn is null or (turn >= 0 and turn < 100000)),
  inv       integer not null default 0 check (inv >= 0),
  body      jsonb not null check (jsonb_typeof(body) = 'object' and octet_length(body::text) <= 262144),
  status    text not null default 'new' check (status in ('new', 'seen', 'fixed', 'wontfix', 'dup')),
  triage    text check (triage is null or length(triage) <= 4000)
);
create index if not exists reports_at_idx on public.reports (at desc);
create index if not exists reports_status_idx on public.reports (status, at desc);
alter table public.reports enable row level security;
alter table public.reports force row level security;
revoke all on public.reports from anon, authenticated;
grant all on public.reports to service_role;

create or replace function public.report_put(p_row jsonb)
returns jsonb
language plpgsql
volatile
security invoker
set search_path = public
as $$
declare nid bigint; t integer;
begin
  if p_row is null or jsonb_typeof(p_row) <> 'object' or jsonb_typeof(p_row->'body') is distinct from 'object' then
    raise exception 'report_put: a report is an object with an object body';
  end if;
  -- one report at a time through the caps (two racing inserts cannot both slip under them)
  perform pg_advisory_xact_lock(hashtext('dawnblade-reports'));
  if (select count(*) from public.reports where at > now() - interval '1 hour') >= 120 then return jsonb_build_object('busy', true); end if;
  if (select count(*) from public.reports where status in ('new', 'seen')) >= 5000 then return jsonb_build_object('full', true); end if;
  t := case when jsonb_typeof(p_row->'turn') = 'number' then (p_row->>'turn')::numeric::integer else null end;
  insert into public.reports (note, kind, app_ver, data_ver, source, hero, turn, inv, body)
    values (coalesce(p_row->>'note', ''), p_row->>'kind', p_row->>'appVer', p_row->>'dataVer', p_row->>'source', p_row->>'hero', t,
            coalesce(case when jsonb_typeof(p_row->'inv') = 'number' then (p_row->>'inv')::numeric::integer end, 0), p_row->'body')
    returning id into nid;
  return jsonb_build_object('id', nid);
end;
$$;

create or replace function public.report_mark(p_id bigint, p_status text, p_triage text default null)
returns jsonb
language plpgsql
volatile
security invoker
set search_path = public
as $$
declare n integer;
begin
  update public.reports set status = p_status, triage = coalesce(p_triage, triage) where id = p_id;
  get diagnostics n = row_count;
  return jsonb_build_object('marked', n);
end;
$$;

revoke all on function public.report_put(jsonb) from public, anon, authenticated;
revoke all on function public.report_mark(bigint, text, text) from public, anon, authenticated;
grant execute on function public.report_put(jsonb) to service_role;
grant execute on function public.report_mark(bigint, text, text) to service_role;
notify pgrst, 'reload schema';

-- SELF-CHECK (rolled into the file's last row; leaves no test rows: every row it writes carries the note 'zz-report-check' and is deleted)
do $$
declare r jsonb; i bigint; n integer;
begin
  r := public.report_put(jsonb_build_object('note', 'zz-report-check', 'kind', 'rules', 'appVer', '0.00', 'dataVer', 'zz', 'source', 'zz', 'hero', 'kayo', 'turn', 3, 'inv', 1,
                                            'body', jsonb_build_object('_v', 3, 'note', 'zz-report-check')));
  if r ? 'busy' or r ? 'full' then
    raise notice 'report_put is capped right now (%): the insert path was not exercised', r;
  else
    i := (r->>'id')::bigint;
    if i is null or i < 1 then raise exception 'report_put did not answer an id: %', r; end if;
    if (select count(*) from public.reports where id = i and note = 'zz-report-check' and kind = 'rules' and turn = 3 and inv = 1 and status = 'new' and body->>'_v' = '3') <> 1 then
      raise exception 'report_put did not store the row as sent';
    end if;
    r := public.report_mark(i, 'seen', 'zz triage');
    if (r->>'marked')::int <> 1 or (select status from public.reports where id = i) <> 'seen' then raise exception 'report_mark did not mark the row'; end if;
  end if;
  -- the boundary: a body that is not an object, a kind off the list, a note too long, an out-of-range turn are all refused by the SQL itself
  begin perform public.report_put(jsonb_build_object('note', 'zz-report-check', 'body', '[1]'::jsonb)); raise exception 'zz-not-refused'; exception when others then if sqlerrm = 'zz-not-refused' then raise exception 'an array body was stored'; end if; end;
  begin perform public.report_put(jsonb_build_object('note', 'zz-report-check', 'kind', 'zz', 'body', '{}'::jsonb)); raise exception 'zz-not-refused'; exception when others then if sqlerrm = 'zz-not-refused' then raise exception 'a kind off the list was stored'; end if; end;
  begin perform public.report_put(jsonb_build_object('note', repeat('x', 2001), 'body', '{}'::jsonb)); raise exception 'zz-not-refused'; exception when others then if sqlerrm = 'zz-not-refused' then raise exception 'a 2001-character note was stored'; end if; end;
  begin perform public.report_put(jsonb_build_object('note', 'zz-report-check', 'turn', 100000, 'body', '{}'::jsonb)); raise exception 'zz-not-refused'; exception when others then if sqlerrm = 'zz-not-refused' then raise exception 'turn 100000 was stored'; end if; end;
  delete from public.reports where note = 'zz-report-check';
  if (select count(*) from public.reports where note = 'zz-report-check') <> 0 then raise exception 'the self-check left rows behind'; end if;
  -- no access for the public roles
  if has_table_privilege('anon', 'public.reports', 'select') or has_table_privilege('anon', 'public.reports', 'insert') or has_table_privilege('authenticated', 'public.reports', 'select') then
    raise exception 'anon/authenticated can touch reports';
  end if;
  if has_function_privilege('anon', 'public.report_put(jsonb)', 'execute') or has_function_privilege('authenticated', 'public.report_mark(bigint, text, text)', 'execute') then
    raise exception 'anon/authenticated can call the report functions';
  end if;
  if not (select relrowsecurity and relforcerowsecurity from pg_class where oid = 'public.reports'::regclass) then raise exception 'reports is not under forced RLS'; end if;
end $$;
select 'ok' as dawnblade_reports;
