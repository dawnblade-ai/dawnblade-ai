-- server/supabase/014_seek_lean.sql — THE QUEUE KEYED BY KIND: A LEAN RANKED SEEK ONLY MEETS A LEAN RANKED SEEK (SERVER, M13 S5c). Run after 001..013; safe to run twice.
--
-- 009/010's seek_step paired by `ranked` alone. M13 S5c added LEAN ranked tables (the phones play peer to peer; the function keeps commitments and
-- records): the function's own check (referee.js `seekGood`) refuses to hand a lean table to a refereed seeker and back — but the QUEUE had already
-- marked the waiting seek TAKEN, so the lean seeker waited on a seek nobody was coming to (stranded until it aged out). Now a seek carries `lean`
-- and a step only takes a seek of the SAME kind: friendly, refereed ranked, or lean ranked.
--   * seeks.lean       boolean, default false; a lean seek is always ranked (check constraint seeks_lean_ranked).
--   * seek_step(p_player, p_ranked, p_lean, p_table, p_ttl)  010's contract and body exactly, plus: the candidate must have `lean = p_lean`; a caller
--     whose own seek is of another kind (ranked OR lean differs) drops it (`drop` names its table), as 009 did for friendly <-> ranked; the
--     inserted seek carries p_lean. p_lean true with p_ranked false raises.
--   * seek_step(p_player, p_ranked, p_table, p_ttl)   the 4-argument form every function before v7.92 calls: now p_lean = false. An old function
--     keeps working against 014 (it never seeks lean), and a new function sends p_lean only on a lean seek, so its friendly and refereed seeks
--     work against a project without 014 too. RUN 014 BEFORE the page that seeks lean by default goes live.
-- seek_cancel, seek_count (a lean seek counts as ranked) and 011's wait log (lean waits count as ranked) are untouched.
-- Same lock and transaction discipline as 009/010. Nothing here is callable with the publishable key: service_role alone may execute.

alter table public.seeks add column if not exists lean boolean not null default false;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'seeks_lean_ranked' and conrelid = 'public.seeks'::regclass) then
    alter table public.seeks add constraint seeks_lean_ranked check (not lean or ranked);
  end if;
end $$;
drop index if exists public.seeks_queue_idx;
create index if not exists seeks_queue_kind_idx on public.seeks (ranked, lean, created_at, player_id) where taken_at is null;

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
    my_rating := coalesce((select r.rating from public.ratings r where r.player_id = p_player), public.rating_start());
    if has_mine then my_wait := extract(epoch from (now() - mine.created_at)); end if;
  end if;
  select o.* into other from public.seeks o
   where o.player_id <> p_player and o.ranked = p_ranked and o.lean = p_lean and o.taken_at is null
     and (not p_ranked or abs(coalesce((select r.rating from public.ratings r where r.player_id = o.player_id), public.rating_start()) - my_rating)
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

-- the 4-argument form (functions before v7.92): never lean
create or replace function public.seek_step(p_player text, p_ranked boolean, p_table text, p_ttl integer)
returns jsonb
language sql
security invoker
set search_path = public
as 'select public.seek_step(p_player, p_ranked, false, p_table, p_ttl)';

revoke all on function public.seek_step(text, boolean, boolean, text, integer) from public, anon, authenticated;
grant execute on function public.seek_step(text, boolean, boolean, text, integer) to service_role;
revoke all on function public.seek_step(text, boolean, text, integer) from public, anon, authenticated;
grant execute on function public.seek_step(text, boolean, text, integer) to service_role;
notify pgrst, 'reload schema';

-- ---- self-check (leaves nothing behind: its own "zz-lean-" players; 011's wait-log rows it causes are removed) ----
do $$
declare r jsonb; a text := 'zz-lean-a'; b text := 'zz-lean-b'; c text := 'zz-lean-c'; d text := 'zz-lean-d'; mark bigint;
begin
  mark := coalesce((select max(id) from public.seek_wait_log), 0);
  delete from public.seeks where player_id like 'zz-lean-%';
  delete from public.players where id like 'zz-lean-%';
  insert into public.players (id) values (a), (b), (c), (d);
  -- a lean seeker waits; a REFEREED ranked seeker is not handed it, and the lean seek stays untaken
  r := public.seek_step(a, true, true, 'ZZLNA1', 60);
  if r->>'state' is distinct from 'waiting' or r->>'table' is distinct from 'ZZLNA1' then raise exception 'the first lean seeker did not wait: %', r; end if;
  if not (select lean from public.seeks where player_id = a) then raise exception 'a lean seek was not written lean'; end if;
  r := public.seek_step(b, true, false, null, 60);
  if r->>'state' is distinct from 'none' then raise exception 'a refereed ranked seeker was matched to a lean seek: %', r; end if;
  r := public.seek_step(b, true, null, 60);
  if r->>'state' is distinct from 'none' then raise exception 'the 4-argument seek_step matched a lean seek: %', r; end if;
  if (select taken_at from public.seeks where player_id = a) is not null then raise exception 'a lean seek was taken by a refereed seeker'; end if;
  -- the refereed seeker waits; a second lean seeker meets the lean one, not the refereed one (which is older)
  r := public.seek_step(b, true, false, 'ZZLNB1', 60);
  update public.seeks set created_at = now() - interval '5 seconds' where player_id = b;
  r := public.seek_step(c, true, true, null, 60);
  if r->>'state' is distinct from 'matched' or r->>'table' is distinct from 'ZZLNA1' then raise exception 'a lean seeker did not meet the waiting lean seek: %', r; end if;
  if (select taken_at from public.seeks where player_id = b) is not null then raise exception 'a lean seeker took a refereed seek'; end if;
  -- a lean seeker is not handed the waiting refereed seek
  r := public.seek_step(d, true, true, null, 60);
  if r->>'state' is distinct from 'none' then raise exception 'a lean seeker was matched to a refereed seek: %', r; end if;
  -- a refereed seeker still meets a refereed one (4-argument form included)
  r := public.seek_step(d, true, null, 60);
  if r->>'state' is distinct from 'matched' or r->>'table' is distinct from 'ZZLNB1' then raise exception 'the 4-argument seek_step did not pair two refereed seekers: %', r; end if;
  delete from public.seeks where player_id like 'zz-lean-%';
  -- switching lean <-> refereed drops the old table
  r := public.seek_step(c, true, true, 'ZZLNC2', 60);
  r := public.seek_step(c, true, false, null, 60);
  if r->>'state' is distinct from 'none' or r->>'drop' is distinct from 'ZZLNC2' then raise exception 'switching lean to refereed did not drop the old table: %', r; end if;
  -- a lean seek is ranked
  begin
    r := public.seek_step(a, false, true, 'ZZLNA3', 60);
    raise exception 'zz-not-raised';
  exception when others then
    if sqlerrm = 'zz-not-raised' then raise exception 'a lean friendly seek was accepted'; end if;
  end;
  -- friendly is untouched, and never meets a ranked seek
  delete from public.seeks where player_id like 'zz-lean-%';
  r := public.seek_step(d, true, false, 'ZZLND4', 60);
  r := public.seek_step(a, false, false, 'ZZLNA4', 60);
  if r->>'state' is distinct from 'waiting' then raise exception 'a friendly seeker was matched to a ranked seek: %', r; end if;
  r := public.seek_step(b, false, null, 60);
  if r->>'state' is distinct from 'matched' or r->>'table' is distinct from 'ZZLNA4' then raise exception 'two friendly seekers did not pair: %', r; end if;
  -- privileges
  if has_function_privilege('anon', 'public.seek_step(text,boolean,boolean,text,integer)', 'execute') then raise exception 'anon may call the 5-argument seek_step'; end if;
  if has_function_privilege('authenticated', 'public.seek_step(text,boolean,boolean,text,integer)', 'execute') then raise exception 'authenticated may call the 5-argument seek_step'; end if;
  if has_function_privilege('anon', 'public.seek_step(text,boolean,text,integer)', 'execute') then raise exception 'anon may call seek_step'; end if;
  if not has_function_privilege('service_role', 'public.seek_step(text,boolean,boolean,text,integer)', 'execute') then raise exception 'service_role may not call the 5-argument seek_step'; end if;
  if not has_function_privilege('service_role', 'public.seek_step(text,boolean,text,integer)', 'execute') then raise exception 'service_role may not call seek_step'; end if;
  delete from public.seeks where player_id like 'zz-lean-%';
  delete from public.players where id like 'zz-lean-%';
  delete from public.seek_wait_log where id > mark;
end $$;
select 'ok' as dawnblade_seek_lean;
