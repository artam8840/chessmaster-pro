-- Leaderboard and the daily puzzle. Run once in the Supabase SQL editor after
-- schema.sql and 2026-12-01-glicko2.sql. Safe to run again.
--
-- The calendar day is Asia/Tehran (UTC+3:30, no DST). Everyone gets the same puzzle
-- for that civil date; the client picks it from the puzzle set. This file only
-- stores each signed-in user's result and computes the streak.
--
-- Established ratings have RD under 110 (the same cutoff the site uses before it
-- shows "?"). Those rows are ranked. Higher RD stays in a separate provisional list
-- with no rank, so a new 1500 does not sit above someone who has actually played.
--
-- The client RPCs are granted explicitly. This project does not grant table rights
-- on its own. There is no insert/update/delete grant: daily_mark is the only writer,
-- and it refuses any day other than today.

create table if not exists public.daily_puzzle_results (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  solved boolean not null default false,
  failed boolean not null default false,
  attempts int not null default 0,
  solved_at timestamptz,
  primary key (user_id, day)
);

alter table public.daily_puzzle_results enable row level security;

drop policy if exists daily_read_own on public.daily_puzzle_results;
create policy daily_read_own on public.daily_puzzle_results
  for select to authenticated using (user_id = auth.uid());

grant select on public.daily_puzzle_results to authenticated;

create or replace function public.leaderboard(p_kind text, p_limit int default 100)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  lim int := least(100, greatest(1, coalesce(p_limit, 100)));
  uid uuid := auth.uid();
  kind text := p_kind;
  top jsonb;
  prov jsonb;
  me jsonb;
begin
  if kind not in ('bullet', 'blitz', 'rapid', 'puzzles') then
    return jsonb_build_object('ok', false, 'error', 'kind');
  end if;
  with rated as (
    select pr.user_id, p.username, p.display_name, p.avatar,
           pr.rating, pr.rd, pr.games, pr.peak,
           (pr.rd >= 110) as provisional
    from public.player_ratings pr
    join public.profiles p on p.id = pr.user_id
    where pr.category = kind
  ), ranked as (
    select r.*, row_number() over (order by r.rating desc, r.games desc, r.username) as rank
    from rated r
    where not r.provisional
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'rank', rank, 'user_id', user_id, 'username', username, 'display_name', display_name,
      'avatar', avatar, 'rating', round(rating)::int, 'rd', round(rd)::int,
      'games', games, 'peak', round(peak)::int, 'provisional', false,
      'you', uid is not null and user_id = uid
    ) order by rank), '[]'::jsonb)
  into top
  from ranked
  where rank <= lim;

  select coalesce(jsonb_agg(jsonb_build_object(
      'rank', null, 'user_id', user_id, 'username', username, 'display_name', display_name,
      'avatar', avatar, 'rating', round(rating)::int, 'rd', round(rd)::int,
      'games', games, 'peak', round(peak)::int, 'provisional', true,
      'you', uid is not null and user_id = uid
    ) order by rating desc, username), '[]'::jsonb)
  into prov
  from (
    select * from (
      select pr.user_id, p.username, p.display_name, p.avatar, pr.rating, pr.rd, pr.games, pr.peak
      from public.player_ratings pr
      join public.profiles p on p.id = pr.user_id
      where pr.category = kind and pr.rd >= 110
      order by pr.rating desc, p.username
      limit 50
    ) s
  ) q;

  select jsonb_build_object(
      'rank', rk.rank, 'user_id', rk.user_id, 'username', rk.username,
      'display_name', rk.display_name, 'avatar', rk.avatar,
      'rating', round(rk.rating)::int, 'rd', round(rk.rd)::int,
      'games', rk.games, 'peak', round(rk.peak)::int,
      'provisional', rk.provisional, 'in_top', rk.rank is not null and rk.rank <= lim
    )
  into me
  from (
    select r.*, case when r.provisional then null else
      1 + (select count(*) from public.player_ratings o
           join public.profiles op on op.id = o.user_id
           where o.category = kind and o.rd < 110
             and (o.rating > r.rating
               or (o.rating = r.rating and o.games > r.games)
               or (o.rating = r.rating and o.games = r.games and op.username < r.username)))
    end as rank
    from (
      select pr.user_id, p.username, p.display_name, p.avatar, pr.rating, pr.rd, pr.games, pr.peak,
             (pr.rd >= 110) as provisional
      from public.player_ratings pr
      join public.profiles p on p.id = pr.user_id
      where pr.user_id = uid and pr.category = kind
    ) r
  ) rk;

  return jsonb_build_object('ok', true, 'kind', kind, 'rows', top, 'provisional_rows', prov, 'me', me);
end;
$$;

create or replace function public.daily_status()
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  today date := (timezone('Asia/Tehran', now()))::date;
  rec public.daily_puzzle_results%rowtype;
  streak int := 0;
  best int := 0;
  run int := 0;
  cursor date;
  d date;
  prev date;
begin
  if uid is null then
    return jsonb_build_object('ok', false, 'error', 'auth', 'day', today);
  end if;
  select * into rec from public.daily_puzzle_results where user_id = uid and day = today;
  if coalesce(rec.failed, false) then
    streak := 0;
  else
    cursor := case when coalesce(rec.solved, false) then today else today - 1 end;
    while exists (
      select 1 from public.daily_puzzle_results r
      where r.user_id = uid and r.day = cursor and r.solved and not r.failed
    ) loop
      streak := streak + 1;
      cursor := cursor - 1;
    end loop;
  end if;
  for d in
    select day from public.daily_puzzle_results
    where user_id = uid and solved and not failed
    order by day
  loop
    if prev is not null and d = prev + 1 then run := run + 1; else run := 1; end if;
    if run > best then best := run; end if;
    prev := d;
  end loop;
  return jsonb_build_object(
    'ok', true, 'day', today,
    'solved', coalesce(rec.solved, false),
    'failed', coalesce(rec.failed, false),
    'attempts', coalesce(rec.attempts, 0),
    'streak', streak, 'best', best
  );
end;
$$;

-- First result of the Tehran day is the one that counts. A later practice solve
-- cannot turn a failed day into a streak day, and a second solve does not add a day.
create or replace function public.daily_mark(p_outcome text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  today date := (timezone('Asia/Tehran', now()))::date;
  rec public.daily_puzzle_results%rowtype;
begin
  if uid is null then
    return jsonb_build_object('ok', false, 'error', 'auth');
  end if;
  if p_outcome not in ('solved', 'failed') then
    return jsonb_build_object('ok', false, 'error', 'outcome');
  end if;
  select * into rec from public.daily_puzzle_results where user_id = uid and day = today for update;
  if not found then
    insert into public.daily_puzzle_results (user_id, day, solved, failed, attempts, solved_at)
    values (uid, today, p_outcome = 'solved', p_outcome = 'failed', 1,
            case when p_outcome = 'solved' then now() else null end);
  else
    update public.daily_puzzle_results set attempts = attempts + 1
    where user_id = uid and day = today;
  end if;
  return public.daily_status();
end;
$$;

revoke all on function public.leaderboard(text, int) from public;
grant execute on function public.leaderboard(text, int) to anon, authenticated;

revoke all on function public.daily_status() from public;
grant execute on function public.daily_status() to authenticated;

revoke all on function public.daily_mark(text) from public;
grant execute on function public.daily_mark(text) to authenticated;
