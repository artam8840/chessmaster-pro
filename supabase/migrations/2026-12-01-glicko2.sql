-- Glicko-2 ratings. Run this in the Supabase SQL editor after schema.sql.
-- Clients can read ratings. Only the security-definer functions below can write them.
-- Until this file has been run, the site keeps showing on-device ratings and hides rated-server features.

create table if not exists public.player_ratings (
  user_id uuid not null references public.profiles (id) on delete cascade,
  category text not null check (category in ('bullet', 'blitz', 'rapid', 'puzzles')),
  rating double precision not null default 1500,
  rd double precision not null default 350,
  vol double precision not null default 0.06,
  games int not null default 0,
  wins int not null default 0,
  losses int not null default 0,
  draws int not null default 0,
  peak double precision not null default 1500,
  primary key (user_id, category)
);

create table if not exists public.rating_history (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  category text not null,
  rating double precision not null,
  rd double precision not null,
  game_id uuid,
  at timestamptz not null default now()
);

create index if not exists rating_history_user_idx on public.rating_history (user_id, category, at desc);

alter table public.player_ratings enable row level security;
alter table public.rating_history enable row level security;

drop policy if exists player_ratings_read on public.player_ratings;
create policy player_ratings_read on public.player_ratings for select using (true);
drop policy if exists rating_history_read on public.rating_history;
create policy rating_history_read on public.rating_history for select using (true);
-- No insert, update, or delete policy: anon and authenticated clients cannot write.
-- Newer projects do not grant table privileges automatically. RLS still applies on top of this.
grant select on public.player_ratings, public.rating_history to anon, authenticated;

alter table public.online_games add column if not exists pgn text not null default '';

create or replace function public.cm_glicko_update(
  p_user uuid, p_cat text, p_opp double precision, p_opp_rd double precision, p_score double precision, p_game uuid
) returns public.player_ratings
language plpgsql security definer set search_path = public as $$
declare
  row public.player_ratings%rowtype;
  scale constant double precision := 173.7178;
  tau constant double precision := 0.5;
  mu double precision; phi double precision; sigma double precision;
  muj double precision; phij double precision; gg double precision; ee double precision;
  inv_v double precision := 0; dsum double precision := 0; v double precision; delta double precision;
  a double precision; b double precision; fa double precision; fb double precision;
  cval double precision; fc double precision; k int;
  vol double precision; phi_star double precision; phi_p double precision; mu_p double precision;
  ex double precision; num double precision; den double precision;
begin
  insert into public.player_ratings (user_id, category)
  values (p_user, p_cat)
  on conflict (user_id, category) do nothing;
  select * into row from public.player_ratings where user_id = p_user and category = p_cat for update;
  mu := (row.rating - 1500) / scale;
  phi := row.rd / scale;
  sigma := row.vol;
  muj := (p_opp - 1500) / scale;
  phij := p_opp_rd / scale;
  gg := 1 / sqrt(1 + 3 * phij * phij / (pi() * pi()));
  ee := 1 / (1 + exp(-gg * (mu - muj)));
  inv_v := gg * gg * ee * (1 - ee);
  dsum := gg * (p_score - ee);
  v := 1 / inv_v;
  delta := v * dsum;
  a := ln(sigma * sigma);
  if delta * delta > phi * phi + v then
    b := ln(delta * delta - phi * phi - v);
  else
    k := 1;
    loop
      ex := exp(a - k * tau);
      num := ex * (delta * delta - phi * phi - v - ex);
      den := 2 * power(phi * phi + v + ex, 2);
      exit when (num / den - ((a - k * tau) - a) / (tau * tau)) >= 0;
      k := k + 1;
      exit when k > 20;
    end loop;
    b := a - k * tau;
  end if;
  ex := exp(a);
  num := ex * (delta * delta - phi * phi - v - ex);
  den := 2 * power(phi * phi + v + ex, 2);
  fa := num / den;
  ex := exp(b);
  num := ex * (delta * delta - phi * phi - v - ex);
  den := 2 * power(phi * phi + v + ex, 2);
  fb := num / den - (b - a) / (tau * tau);
  for i in 1..80 loop
    exit when abs(b - a) <= 1e-6;
    cval := a + (a - b) * fa / (fb - fa);
    ex := exp(cval);
    num := ex * (delta * delta - phi * phi - v - ex);
    den := 2 * power(phi * phi + v + ex, 2);
    fc := num / den - (cval - a) / (tau * tau);
    if fc * fb <= 0 then
      a := b; fa := fb;
    else
      fa := fa / 2;
    end if;
    b := cval; fb := fc;
  end loop;
  vol := exp(a / 2);
  phi_star := sqrt(phi * phi + vol * vol);
  phi_p := 1 / sqrt(1 / (phi_star * phi_star) + 1 / v);
  mu_p := mu + phi_p * phi_p * dsum;
  row.rating := scale * mu_p + 1500;
  row.rd := least(350, scale * phi_p);
  row.vol := vol;
  row.games := row.games + 1;
  if p_score > 0.9 then row.wins := row.wins + 1;
  elsif p_score < 0.1 then row.losses := row.losses + 1;
  else row.draws := row.draws + 1;
  end if;
  row.peak := greatest(row.peak, row.rating);
  update public.player_ratings set
    rating = row.rating, rd = row.rd, vol = row.vol, games = row.games,
    wins = row.wins, losses = row.losses, draws = row.draws, peak = row.peak
  where user_id = p_user and category = p_cat;
  insert into public.rating_history (user_id, category, rating, rd, game_id)
  values (p_user, p_cat, row.rating, row.rd, p_game);
  return row;
end;
$$;

revoke all on function public.cm_glicko_update(uuid, text, double precision, double precision, double precision, uuid) from public, anon, authenticated;

-- Keep a client update of profiles.ratings from sticking. The table above is the source of truth.
create or replace function public.cm_keep_server_ratings()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  cats text[] := array['bullet', 'blitz', 'rapid', 'puzzles'];
  cat text; r public.player_ratings%rowtype;
begin
  if not exists (select 1 from public.player_ratings where user_id = new.id) then
    return new;
  end if;
  foreach cat in array cats loop
    select * into r from public.player_ratings where user_id = new.id and category = cat;
    if found then
      new.ratings := jsonb_set(coalesce(new.ratings, '{}'::jsonb), array[cat], to_jsonb(round(r.rating)::int), true);
    end if;
  end loop;
  return new;
end;
$$;

drop trigger if exists profiles_keep_ratings on public.profiles;
create trigger profiles_keep_ratings before update on public.profiles
for each row execute function public.cm_keep_server_ratings();

-- Game end updates both players in one transaction. Clients still call cm_finish; they cannot pass a rating.
create or replace function public.cm_finish(p_id uuid, p_result text, p_reason text, p_winner text)
returns public.online_games
language plpgsql security definer set search_path = public as $$
declare
  g public.online_games%rowtype;
  sw numeric; sb numeric;
  wr public.player_ratings%rowtype;
  br public.player_ratings%rowtype;
  wrd double precision; brd double precision;
  wrec jsonb; brec jsonb;
  tc text;
  pgn text;
begin
  select * into g from public.online_games where id = p_id for update;
  if not found or g.status <> 'active' then
    return g;
  end if;
  g.status := 'finished';
  g.result := p_result;
  g.reason := p_reason;
  g.winner := p_winner;
  g.version := g.version + 1;
  g.draw_offer := null;
  pgn := coalesce(g.pgn, '');
  if g.rated and g.cat in ('bullet', 'blitz', 'rapid') then
    sw := case when p_winner is null then 0.5 when p_winner = 'w' then 1 else 0 end;
    sb := 1 - sw;
    select rd into brd from public.player_ratings where user_id = g.black_id and category = g.cat;
    select rd into wrd from public.player_ratings where user_id = g.white_id and category = g.cat;
    wr := public.cm_glicko_update(g.white_id, g.cat, g.black_rating, coalesce(brd, 350), sw, g.id);
    br := public.cm_glicko_update(g.black_id, g.cat, g.white_rating, coalesce(wrd, 350), sb, g.id);
    g.white_delta := round(wr.rating)::int - g.white_rating;
    g.black_delta := round(br.rating)::int - g.black_rating;
  end if;
  tc := case when g.tc_base % 60 = 0 then (g.tc_base / 60)::text else g.tc_base::text || 's' end || '+' || g.tc_inc::text;
  wrec := jsonb_build_object(
    'id', g.id::text, 'opp', g.black_name, 'oppRating', g.black_rating,
    'res', case when p_winner is null then 'D' when p_winner = 'w' then 'W' else 'L' end,
    'side', 'w', 'tc', tc, 'cat', g.cat, 'delta', g.white_delta,
    'date', to_char(now(), 'YYYY-MM-DD'), 'moves', g.moves, 'pgn', pgn, 'online', true
  );
  brec := jsonb_build_object(
    'id', g.id::text, 'opp', g.white_name, 'oppRating', g.white_rating,
    'res', case when p_winner is null then 'D' when p_winner = 'b' then 'W' else 'L' end,
    'side', 'b', 'tc', tc, 'cat', g.cat, 'delta', g.black_delta,
    'date', to_char(now(), 'YYYY-MM-DD'), 'moves', g.moves, 'pgn', pgn, 'online', true
  );
  insert into public.saved_games (user_id, id, record) values (g.white_id, g.id::text, wrec) on conflict (user_id, id) do update set record = excluded.record;
  insert into public.saved_games (user_id, id, record) values (g.black_id, g.id::text, brec) on conflict (user_id, id) do update set record = excluded.record;
  update public.online_games set
    status = g.status, result = g.result, reason = g.reason, winner = g.winner, version = g.version,
    draw_offer = null, white_delta = g.white_delta, black_delta = g.black_delta, pgn = pgn
  where id = g.id;
  select * into g from public.online_games where id = p_id;
  return g;
end;
$$;

-- Clients call play_move, fetch_game, and the other game RPCs. Those are granted in schema.sql.
-- chess_apply and cm_finish run only inside those security-definer functions, so they stay revoked.
revoke all on function public.cm_finish(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.cm_keep_server_ratings() from public, anon, authenticated;
