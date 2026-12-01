-- ChessMaster Pro cloud schema (Supabase). Run this whole file in the SQL editor
-- after chess.sql, or run schema.sql which contains both.
-- Requires the auth schema (hosted Supabase or `supabase start`).

-- ---------- tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  username_lower text not null unique,
  display_name text not null,
  avatar int not null default 0,
  ratings jsonb not null default '{"bullet":800,"blitz":800,"rapid":800,"puzzles":1200}'::jsonb,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.saved_games (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  record jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.mm_queue (
  user_id uuid primary key references auth.users (id) on delete cascade,
  tc text not null,
  rating int not null default 800,
  status text not null default 'waiting',
  game_id uuid,
  enqueued_at timestamptz not null default now()
);

create table if not exists public.online_games (
  id uuid primary key default gen_random_uuid(),
  white_id uuid not null references auth.users (id) on delete cascade,
  black_id uuid not null references auth.users (id) on delete cascade,
  white_name text not null,
  black_name text not null,
  white_rating int not null,
  black_rating int not null,
  tc_base int not null,
  tc_inc int not null,
  cat text not null,
  fen text not null,
  moves jsonb not null default '[]'::jsonb,
  fen_keys jsonb not null default '[]'::jsonb,
  status text not null default 'active',
  result text,
  reason text,
  winner text,
  white_clock_ms int not null,
  black_clock_ms int not null,
  turn_started_at timestamptz not null default now(),
  draw_offer uuid,
  draw_ply int not null default -99,
  rematch_w boolean not null default false,
  rematch_b boolean not null default false,
  rematch_id uuid,
  white_seen timestamptz not null default now(),
  black_seen timestamptz not null default now(),
  rated boolean not null default true,
  version int not null default 1,
  white_delta int,
  black_delta int,
  your_note text,
  created_at timestamptz not null default now()
);

create table if not exists public.friend_invites (
  code text primary key,
  host_id uuid not null references auth.users (id) on delete cascade,
  tc text not null,
  game_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists mm_queue_wait_idx on public.mm_queue (tc, enqueued_at) where status = 'waiting';
create index if not exists online_games_white_idx on public.online_games (white_id) where status = 'active';
create index if not exists online_games_black_idx on public.online_games (black_id) where status = 'active';
create index if not exists saved_games_user_idx on public.saved_games (user_id, created_at desc);
create index if not exists friend_invites_host_idx on public.friend_invites (host_id);

-- ---------- helpers ----------
create or replace function public.cm_cat(base int)
returns text language sql immutable as $$
  select case when base < 180 then 'bullet' when base < 600 then 'blitz' else 'rapid' end;
$$;

create or replace function public.cm_parse_tc(p_tc text, out base int, out inc int)
language plpgsql immutable as $$
begin
  if p_tc is null or p_tc !~ '^[0-9]{1,5}\+[0-9]{1,3}$' then
    base := null; inc := null; return;
  end if;
  base := split_part(p_tc, '+', 1)::int;
  inc := split_part(p_tc, '+', 2)::int;
  if base < 30 or base > 3600 or inc < 0 or inc > 60 then
    base := null; inc := null;
  end if;
end;
$$;

create or replace function public.cm_rating(data jsonb, cat text)
returns int language sql immutable as $$
  select coalesce((data #>> array['ratings', cat, 'elo'])::int, case when cat = 'puzzles' then 1200 else 800 end);
$$;

-- Apply one Elo update inside a profile data blob. score is 1, 0 or 0.5. Returns (data, delta, newElo).
create or replace function public.cm_apply_elo(data jsonb, cat text, opp int, score numeric)
returns jsonb
language plpgsql immutable as $$
declare
  r jsonb := coalesce(data #> array['ratings', cat], jsonb_build_object('elo', 800, 'peak', 800, 'games', 0, 'wins', 0, 'delta', 0, 'history', jsonb_build_array(800)));
  elo int := coalesce((r->>'elo')::int, 800);
  old int := elo;
  games int := coalesce((r->>'games')::int, 0);
  k int := case when games < 20 then 40 when elo >= 2000 then 16 else 24 end;
  delta int := round(k * (score - (1.0 / (1 + power(10::numeric, (opp - elo)::numeric / 400)))));
  hist jsonb;
begin
  if score = 1 and delta < 1 then delta := 1; end if;
  if score = 0 and delta > -1 then delta := -1; end if;
  elo := greatest(100, elo + delta);
  hist := coalesce(r->'history', '[]'::jsonb) || to_jsonb(elo);
  if jsonb_array_length(hist) > 60 then
    select coalesce(jsonb_agg(v order by ord), '[]'::jsonb) into hist
    from (
      select v, ord from jsonb_array_elements(hist) with ordinality t(v, ord)
      where ord > jsonb_array_length(hist) - 60
    ) s;
  end if;
  r := jsonb_build_object(
    'elo', elo,
    'peak', greatest(coalesce((r->>'peak')::int, elo), elo),
    'games', games + 1,
    'wins', coalesce((r->>'wins')::int, 0) + case when score = 1 then 1 else 0 end,
    'delta', elo - old,
    'history', hist
  );
  if data is null then data := '{}'::jsonb; end if;
  if data->'ratings' is null then data := jsonb_set(data, '{ratings}', '{}'::jsonb, true); end if;
  return jsonb_set(data, array['ratings', cat], r, true);
end;
$$;

create or replace function public.game_json(g public.online_games, uid uuid)
returns jsonb
language plpgsql stable as $$
declare
  you text;
begin
  you := case when uid = g.white_id then 'w' when uid = g.black_id then 'b' else null end;
  return jsonb_build_object(
    'id', g.id,
    'status', g.status,
    'fen', g.fen,
    'moves', g.moves,
    'whiteId', g.white_id,
    'blackId', g.black_id,
    'whiteName', g.white_name,
    'blackName', g.black_name,
    'whiteRating', g.white_rating,
    'blackRating', g.black_rating,
    'you', you,
    'tcBase', g.tc_base,
    'tcInc', g.tc_inc,
    'cat', g.cat,
    'whiteClockMs', g.white_clock_ms,
    'blackClockMs', g.black_clock_ms,
    'turnStartedAt', g.turn_started_at,
    'serverNow', clock_timestamp(),
    'drawOffer', g.draw_offer,
    'result', g.result,
    'reason', g.reason,
    'winner', g.winner,
    'version', g.version,
    'rated', g.rated,
    'rematchId', g.rematch_id,
    'whiteDelta', g.white_delta,
    'blackDelta', g.black_delta,
    'whiteSeen', g.white_seen,
    'blackSeen', g.black_seen,
    'createdAt', g.created_at
  );
end;
$$;

create or replace function public.cm_finish(p_id uuid, p_result text, p_reason text, p_winner text)
returns public.online_games
language plpgsql security definer set search_path = public as $$
declare
  g public.online_games%rowtype;
  sw numeric; sb numeric;
  dw int; db int;
  wd jsonb; bd jsonb;
  wdata jsonb; bdata jsonb;
  wrec jsonb; brec jsonb;
  tc text;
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
  if g.rated then
    sw := case when p_winner is null then 0.5 when p_winner = 'w' then 1 else 0 end;
    sb := 1 - sw;
    select data into wdata from public.profiles where id = g.white_id for update;
    select data into bdata from public.profiles where id = g.black_id for update;
    wd := public.cm_apply_elo(wdata, g.cat, g.black_rating, sw);
    dw := coalesce((wd #>> array['ratings', g.cat, 'delta'])::int, 0);
    bd := public.cm_apply_elo(bdata, g.cat, g.white_rating, sb);
    db := coalesce((bd #>> array['ratings', g.cat, 'delta'])::int, 0);
    g.white_delta := dw;
    g.black_delta := db;
    update public.profiles set data = wd,
      ratings = jsonb_set(coalesce(ratings, '{}'::jsonb), array[g.cat], to_jsonb(coalesce((wd #>> array['ratings', g.cat, 'elo'])::int, 800)), true)
      where id = g.white_id;
    update public.profiles set data = bd,
      ratings = jsonb_set(coalesce(ratings, '{}'::jsonb), array[g.cat], to_jsonb(coalesce((bd #>> array['ratings', g.cat, 'elo'])::int, 800)), true)
      where id = g.black_id;
  end if;
  tc := case when g.tc_base % 60 = 0 then (g.tc_base / 60)::text else g.tc_base::text || 's' end || '+' || g.tc_inc::text;
  wrec := jsonb_build_object(
    'id', g.id::text, 'opp', g.black_name || ' (' || g.black_rating || ')',
    'res', case when p_winner is null then 'D' when p_winner = 'w' then 'W' else 'L' end,
    'side', 'w', 'tc', tc, 'cat', g.cat, 'delta', g.white_delta,
    'date', to_char(now(), 'YYYY-MM-DD'), 'moves', ceil(jsonb_array_length(g.moves)::numeric / 2)::int, 'pgn', '', 'online', true
  );
  brec := jsonb_build_object(
    'id', g.id::text, 'opp', g.white_name || ' (' || g.white_rating || ')',
    'res', case when p_winner is null then 'D' when p_winner = 'b' then 'W' else 'L' end,
    'side', 'b', 'tc', tc, 'cat', g.cat, 'delta', g.black_delta,
    'date', to_char(now(), 'YYYY-MM-DD'), 'moves', ceil(jsonb_array_length(g.moves)::numeric / 2)::int, 'pgn', '', 'online', true
  );
  insert into public.saved_games (user_id, id, record) values (g.white_id, g.id::text, wrec) on conflict (user_id, id) do nothing;
  insert into public.saved_games (user_id, id, record) values (g.black_id, g.id::text, brec) on conflict (user_id, id) do nothing;
  update public.online_games set
    status = g.status, result = g.result, reason = g.reason, winner = g.winner, version = g.version,
    draw_offer = null, white_delta = g.white_delta, black_delta = g.black_delta
  where id = g.id;
  select * into g from public.online_games where id = p_id;
  return g;
end;
$$;

create or replace function public.cm_new_game(
  p_white uuid, p_black uuid, p_base int, p_inc int, p_rated boolean
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  wp public.profiles%rowtype;
  bp public.profiles%rowtype;
  gid uuid;
  cat text := public.cm_cat(p_base);
  start_fen text := 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  wr int; br int; ms int;
begin
  select * into wp from public.profiles where id = p_white;
  select * into bp from public.profiles where id = p_black;
  wr := public.cm_rating(wp.data, cat);
  br := public.cm_rating(bp.data, cat);
  ms := p_base * 1000;
  insert into public.online_games (
    white_id, black_id, white_name, black_name, white_rating, black_rating,
    tc_base, tc_inc, cat, fen, fen_keys, white_clock_ms, black_clock_ms, rated
  ) values (
    p_white, p_black, wp.display_name, bp.display_name, wr, br,
    p_base, p_inc, cat, start_fen,
    jsonb_build_array(split_part(start_fen,' ',1)||' '||split_part(start_fen,' ',2)||' '||split_part(start_fen,' ',3)||' '||split_part(start_fen,' ',4)),
    ms, ms, p_rated
  ) returning id into gid;
  return gid;
end;
$$;

-- ---------- auth profile ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  uname text := coalesce(new.raw_user_meta_data->>'username', '');
  dname text := nullif(trim(coalesce(new.raw_user_meta_data->>'display_name', '')), '');
  av int := coalesce((new.raw_user_meta_data->>'avatar')::int, 0);
  lang text := coalesce(new.raw_user_meta_data->>'lang', 'fa');
begin
  if uname !~ '^[A-Za-z0-9][A-Za-z0-9_.-]{2,19}$' then
    raise exception 'errUserChars';
  end if;
  if lower(uname) in ('guest', 'admin', 'chessmaster') then
    raise exception 'errUserReserved';
  end if;
  if dname is null then dname := uname; end if;
  dname := left(dname, 24);
  insert into public.profiles (id, username, username_lower, display_name, avatar, data)
  values (
    new.id, uname, lower(uname), dname, abs(av),
    jsonb_build_object('name', dname, 'avatar', abs(av), 'settings', jsonb_build_object('lang', case when lang = 'en' then 'en' else 'fa' end))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.username_available(p_name text)
returns boolean
language sql stable security definer set search_path = public as $$
  select p_name ~ '^[A-Za-z0-9][A-Za-z0-9_.-]{2,19}$'
    and lower(p_name) not in ('guest', 'admin', 'chessmaster')
    and not exists (select 1 from public.profiles where username_lower = lower(p_name));
$$;

create or replace function public.delete_own_account()
returns void
language plpgsql security definer set search_path = public, auth as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'auth'; end if;
  delete from auth.users where id = uid;
end;
$$;

-- ---------- matchmaking ----------
create or replace function public.join_queue(p_tc text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  base int; inc int;
  opp uuid;
  gid uuid;
  white uuid; black uuid;
  cat text; my_rating int;
  existing uuid;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select id into existing from public.online_games
    where status = 'active' and (white_id = uid or black_id = uid) limit 1;
  if existing is not null then
    return jsonb_build_object('ok', true, 'status', 'paired', 'game_id', existing);
  end if;
  select t.base, t.inc into base, inc from public.cm_parse_tc(p_tc) t;
  if base is null then return jsonb_build_object('ok', false, 'error', 'tc'); end if;
  cat := public.cm_cat(base);
  select public.cm_rating(data, cat) into my_rating from public.profiles where id = uid;
  perform pg_advisory_xact_lock(hashtext('cm-mm-' || p_tc));
  select user_id into opp from public.mm_queue
    where tc = p_tc and status = 'waiting' and user_id <> uid
    order by enqueued_at
    for update skip locked
    limit 1;
  if opp is null then
    insert into public.mm_queue (user_id, tc, rating, status, game_id, enqueued_at)
    values (uid, p_tc, coalesce(my_rating, 800), 'waiting', null, clock_timestamp())
    on conflict (user_id) do update
      set tc = excluded.tc, rating = excluded.rating, status = 'waiting', game_id = null, enqueued_at = excluded.enqueued_at;
    return jsonb_build_object('ok', true, 'status', 'waiting');
  end if;
  if random() < 0.5 then white := uid; black := opp; else white := opp; black := uid; end if;
  gid := public.cm_new_game(white, black, base, inc, true);
  update public.mm_queue set status = 'paired', game_id = gid where user_id in (uid, opp);
  return jsonb_build_object('ok', true, 'status', 'paired', 'game_id', gid);
end;
$$;

create or replace function public.cancel_queue()
returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  delete from public.mm_queue where user_id = uid and status = 'waiting';
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.my_active_game()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g public.online_games%rowtype;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into g from public.online_games
    where status = 'active' and (white_id = uid or black_id = uid)
    order by created_at desc limit 1;
  if not found then return jsonb_build_object('ok', true, 'game', null); end if;
  return jsonb_build_object('ok', true, 'game', public.game_json(g, uid));
end;
$$;

create or replace function public.create_friend_invite(p_tc text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  base int; inc int;
  code text;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select t.base, t.inc into base, inc from public.cm_parse_tc(p_tc) t;
  if base is null then return jsonb_build_object('ok', false, 'error', 'tc'); end if;
  code := substr(md5(random()::text || clock_timestamp()::text || uid::text), 1, 8);
  insert into public.friend_invites (code, host_id, tc) values (code, uid, p_tc);
  return jsonb_build_object('ok', true, 'code', code);
end;
$$;

create or replace function public.join_friend_invite(p_code text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  inv public.friend_invites%rowtype;
  base int; inc int;
  white uuid; black uuid;
  gid uuid;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into inv from public.friend_invites where code = lower(trim(p_code)) for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'invite'); end if;
  if inv.game_id is not null then
    return jsonb_build_object('ok', true, 'status', 'paired', 'game_id', inv.game_id);
  end if;
  if inv.host_id = uid then
    return jsonb_build_object('ok', true, 'status', 'waiting', 'code', inv.code);
  end if;
  select t.base, t.inc into base, inc from public.cm_parse_tc(inv.tc) t;
  if base is null then return jsonb_build_object('ok', false, 'error', 'tc'); end if;
  if random() < 0.5 then white := inv.host_id; black := uid; else white := uid; black := inv.host_id; end if;
  gid := public.cm_new_game(white, black, base, inc, false);
  update public.friend_invites set game_id = gid where code = inv.code;
  return jsonb_build_object('ok', true, 'status', 'paired', 'game_id', gid);
end;
$$;

create or replace function public.friend_status(p_code text)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  inv public.friend_invites%rowtype;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into inv from public.friend_invites where code = lower(trim(p_code));
  if not found or inv.host_id <> uid then return jsonb_build_object('ok', false, 'error', 'invite'); end if;
  if inv.game_id is null then return jsonb_build_object('ok', true, 'status', 'waiting', 'code', inv.code); end if;
  return jsonb_build_object('ok', true, 'status', 'paired', 'game_id', inv.game_id);
end;
$$;

-- ---------- play ----------
create or replace function public.play_move(p_game uuid, p_uci text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g public.online_games%rowtype;
  side text;
  t0 timestamptz := clock_timestamp();
  elapsed int;
  clock_ms int;
  applied jsonb;
  mover_is_white boolean;
  opp_can_mate boolean;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into g from public.online_games where id = p_game for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'missing'); end if;
  if uid = g.white_id then side := 'w'; elsif uid = g.black_id then side := 'b';
  else return jsonb_build_object('ok', false, 'error', 'not_player'); end if;
  if g.status <> 'active' then
    return jsonb_build_object('ok', false, 'error', 'finished', 'game', public.game_json(g, uid));
  end if;
  if split_part(g.fen, ' ', 2) <> side then
    return jsonb_build_object('ok', false, 'error', 'turn', 'game', public.game_json(g, uid));
  end if;
  mover_is_white := side = 'w';
  if g.tc_base > 0 then
    elapsed := greatest(0, floor(extract(epoch from (t0 - g.turn_started_at)) * 1000)::int);
    if mover_is_white then g.white_clock_ms := g.white_clock_ms - elapsed; clock_ms := g.white_clock_ms;
    else g.black_clock_ms := g.black_clock_ms - elapsed; clock_ms := g.black_clock_ms; end if;
    if clock_ms < 0 then
      -- flag fall: draw if the opponent cannot mate
      opp_can_mate := public.chess_can_mate(g.fen, case when side = 'w' then 'b' else 'w' end);
      if opp_can_mate then
        g := public.cm_finish(g.id, case when side = 'w' then '0-1' else '1-0' end, 'timeout', case when side = 'w' then 'b' else 'w' end);
      else
        g := public.cm_finish(g.id, '1/2-1/2', 'timeoutvsinsufficient', null);
      end if;
      return jsonb_build_object('ok', false, 'error', 'timeout', 'game', public.game_json(g, uid));
    end if;
  end if;
  applied := public.chess_apply(g.fen, p_uci, g.fen_keys);
  if coalesce((applied->>'ok')::boolean, false) = false then
    return jsonb_build_object('ok', false, 'error', 'illegal', 'game', public.game_json(g, uid));
  end if;
  if g.tc_base > 0 then
    if mover_is_white then g.white_clock_ms := g.white_clock_ms + g.tc_inc * 1000;
    else g.black_clock_ms := g.black_clock_ms + g.tc_inc * 1000; end if;
  end if;
  g.fen := applied->>'fen';
  g.moves := g.moves || jsonb_build_array(lower(p_uci));
  g.fen_keys := g.fen_keys || jsonb_build_array(applied->>'key');
  g.turn_started_at := t0;
  g.version := g.version + 1;
  g.draw_offer := null;
  if mover_is_white then g.white_seen := t0; else g.black_seen := t0; end if;
  update public.online_games set
    fen = g.fen, moves = g.moves, fen_keys = g.fen_keys, turn_started_at = g.turn_started_at,
    version = g.version, draw_offer = null, white_clock_ms = g.white_clock_ms, black_clock_ms = g.black_clock_ms,
    white_seen = g.white_seen, black_seen = g.black_seen
  where id = g.id;
  if coalesce((applied->>'over')::boolean, false) then
    g := public.cm_finish(g.id, applied->>'result', applied->>'reason', applied->>'winner');
  else
    select * into g from public.online_games where id = p_game;
  end if;
  return jsonb_build_object('ok', true, 'game', public.game_json(g, uid));
end;
$$;

-- Mirrors Rules.canMate: any pawn/rook/queen, or two or more minor pieces.
create or replace function public.chess_can_mate(p_fen text, color text)
returns boolean
language plpgsql immutable as $$
declare
  b text := public.chess_board(split_part(p_fen, ' ', 1));
  i int; p text; n int := 0; bishops int := 0; other int := 0; white boolean := color = 'w';
begin
  if b is null then return true; end if;
  for i in 0..63 loop
    p := substr(b, i + 1, 1);
    if p = '.' then continue; end if;
    if white <> (p = upper(p)) then continue; end if;
    if lower(p) = 'k' then continue; end if;
    if lower(p) = 'n' then n := n + 1;
    elsif lower(p) = 'b' then bishops := bishops + 1;
    else other := other + 1; end if;
  end loop;
  if other > 0 then return true; end if;
  if n + bishops >= 2 then return true; end if;
  return false;
end;
$$;

create or replace function public.resign_game(p_game uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g public.online_games%rowtype;
  side text;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into g from public.online_games where id = p_game for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'missing'); end if;
  if uid = g.white_id then side := 'w'; elsif uid = g.black_id then side := 'b';
  else return jsonb_build_object('ok', false, 'error', 'not_player'); end if;
  if g.status <> 'active' then return jsonb_build_object('ok', true, 'game', public.game_json(g, uid)); end if;
  g := public.cm_finish(g.id, case when side = 'w' then '0-1' else '1-0' end, 'resign', case when side = 'w' then 'b' else 'w' end);
  return jsonb_build_object('ok', true, 'game', public.game_json(g, uid));
end;
$$;

create or replace function public.offer_draw(p_game uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g public.online_games%rowtype;
  ply int;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into g from public.online_games where id = p_game for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'missing'); end if;
  if uid <> g.white_id and uid <> g.black_id then return jsonb_build_object('ok', false, 'error', 'not_player'); end if;
  if g.status <> 'active' then return jsonb_build_object('ok', true, 'game', public.game_json(g, uid)); end if;
  ply := jsonb_array_length(g.moves);
  if g.draw_offer is not null and g.draw_offer <> uid then
    g := public.cm_finish(g.id, '1/2-1/2', 'agreement', null);
    return jsonb_build_object('ok', true, 'accepted', true, 'game', public.game_json(g, uid));
  end if;
  if ply - g.draw_ply < 6 then
    return jsonb_build_object('ok', false, 'error', 'soon', 'game', public.game_json(g, uid));
  end if;
  update public.online_games set draw_offer = uid, draw_ply = ply, version = version + 1 where id = g.id;
  select * into g from public.online_games where id = p_game;
  return jsonb_build_object('ok', true, 'offered', true, 'game', public.game_json(g, uid));
end;
$$;

create or replace function public.respond_draw(p_game uuid, p_accept boolean)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g public.online_games%rowtype;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into g from public.online_games where id = p_game for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'missing'); end if;
  if uid <> g.white_id and uid <> g.black_id then return jsonb_build_object('ok', false, 'error', 'not_player'); end if;
  if g.status <> 'active' then return jsonb_build_object('ok', true, 'game', public.game_json(g, uid)); end if;
  if g.draw_offer is null or g.draw_offer = uid then
    return jsonb_build_object('ok', false, 'error', 'no_offer', 'game', public.game_json(g, uid));
  end if;
  if p_accept then
    g := public.cm_finish(g.id, '1/2-1/2', 'agreement', null);
  else
    update public.online_games set draw_offer = null, version = version + 1 where id = g.id;
    select * into g from public.online_games where id = p_game;
  end if;
  return jsonb_build_object('ok', true, 'game', public.game_json(g, uid));
end;
$$;

create or replace function public.heartbeat(p_game uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g public.online_games%rowtype;
  t0 timestamptz := clock_timestamp();
  opp_seen timestamptz;
  grace interval := interval '20 seconds';
  side text;
  opp_can_mate boolean;
  elapsed int;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into g from public.online_games where id = p_game for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'missing'); end if;
  if uid = g.white_id then side := 'w'; opp_seen := g.black_seen;
  elsif uid = g.black_id then side := 'b'; opp_seen := g.white_seen;
  else return jsonb_build_object('ok', false, 'error', 'not_player'); end if;
  if g.status = 'active' then
    if side = 'w' then update public.online_games set white_seen = t0 where id = g.id;
    else update public.online_games set black_seen = t0 where id = g.id; end if;
    if opp_seen < t0 - grace then
      g := public.cm_finish(g.id, case when side = 'w' then '1-0' else '0-1' end, 'abandon', side);
    elsif g.tc_base > 0 then
      elapsed := greatest(0, floor(extract(epoch from (t0 - g.turn_started_at)) * 1000)::int);
      if split_part(g.fen, ' ', 2) = 'w' and g.white_clock_ms - elapsed < 0 then
        opp_can_mate := public.chess_can_mate(g.fen, 'b');
        if opp_can_mate then g := public.cm_finish(g.id, '0-1', 'timeout', 'b');
        else g := public.cm_finish(g.id, '1/2-1/2', 'timeoutvsinsufficient', null); end if;
      elsif split_part(g.fen, ' ', 2) = 'b' and g.black_clock_ms - elapsed < 0 then
        opp_can_mate := public.chess_can_mate(g.fen, 'w');
        if opp_can_mate then g := public.cm_finish(g.id, '1-0', 'timeout', 'w');
        else g := public.cm_finish(g.id, '1/2-1/2', 'timeoutvsinsufficient', null); end if;
      end if;
    end if;
    select * into g from public.online_games where id = p_game;
  end if;
  return jsonb_build_object('ok', true, 'game', public.game_json(g, uid));
end;
$$;

create or replace function public.claim_timeout(p_game uuid)
returns jsonb
language sql security definer set search_path = public as $$
  select public.heartbeat(p_game);
$$;

create or replace function public.request_rematch(p_game uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g public.online_games%rowtype;
  gid uuid;
  white uuid; black uuid;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into g from public.online_games where id = p_game for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'missing'); end if;
  if uid <> g.white_id and uid <> g.black_id then return jsonb_build_object('ok', false, 'error', 'not_player'); end if;
  if g.status <> 'finished' then return jsonb_build_object('ok', false, 'error', 'active', 'game', public.game_json(g, uid)); end if;
  if g.rematch_id is not null then
    return jsonb_build_object('ok', true, 'status', 'paired', 'game_id', g.rematch_id, 'game', public.game_json(g, uid));
  end if;
  if uid = g.white_id then g.rematch_w := true; else g.rematch_b := true; end if;
  if g.rematch_w and g.rematch_b then
    -- swap colors
    white := g.black_id; black := g.white_id;
    gid := public.cm_new_game(white, black, g.tc_base, g.tc_inc, g.rated);
    update public.online_games set rematch_w = true, rematch_b = true, rematch_id = gid, version = version + 1 where id = g.id;
    return jsonb_build_object('ok', true, 'status', 'paired', 'game_id', gid);
  end if;
  update public.online_games set rematch_w = g.rematch_w, rematch_b = g.rematch_b, version = version + 1 where id = g.id;
  select * into g from public.online_games where id = p_game;
  return jsonb_build_object('ok', true, 'status', 'waiting', 'game', public.game_json(g, uid));
end;
$$;

create or replace function public.fetch_game(p_game uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g public.online_games%rowtype;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into g from public.online_games where id = p_game;
  if not found then return jsonb_build_object('ok', false, 'error', 'missing'); end if;
  if uid <> g.white_id and uid <> g.black_id then return jsonb_build_object('ok', false, 'error', 'not_player'); end if;
  return jsonb_build_object('ok', true, 'game', public.game_json(g, uid));
end;
$$;

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.saved_games enable row level security;
alter table public.mm_queue enable row level security;
alter table public.online_games enable row level security;
alter table public.friend_invites enable row level security;

drop policy if exists profiles_select_self on public.profiles;
create policy profiles_select_self on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists saved_own on public.saved_games;
create policy saved_own on public.saved_games for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists mm_self on public.mm_queue;
create policy mm_self on public.mm_queue for select to authenticated using (user_id = auth.uid());

drop policy if exists og_players on public.online_games;
create policy og_players on public.online_games for select to authenticated
  using (white_id = auth.uid() or black_id = auth.uid());

-- friend invites are reachable only through security-definer RPCs

grant usage on schema public to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.saved_games to authenticated;
grant select on public.mm_queue to authenticated;
grant select on public.online_games to authenticated;

grant execute on function public.username_available(text) to anon, authenticated;
grant execute on function public.join_queue(text) to authenticated;
grant execute on function public.cancel_queue() to authenticated;
grant execute on function public.my_active_game() to authenticated;
grant execute on function public.create_friend_invite(text) to authenticated;
grant execute on function public.join_friend_invite(text) to authenticated;
grant execute on function public.friend_status(text) to authenticated;
grant execute on function public.play_move(uuid, text) to authenticated;
grant execute on function public.resign_game(uuid) to authenticated;
grant execute on function public.offer_draw(uuid) to authenticated;
grant execute on function public.respond_draw(uuid, boolean) to authenticated;
grant execute on function public.heartbeat(uuid) to authenticated;
grant execute on function public.claim_timeout(uuid) to authenticated;
grant execute on function public.request_rematch(uuid) to authenticated;
grant execute on function public.fetch_game(uuid) to authenticated;
grant execute on function public.delete_own_account() to authenticated;

alter table public.online_games replica identity full;
alter table public.mm_queue replica identity full;

revoke all on function public.cm_finish(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.cm_new_game(uuid, uuid, int, int, boolean) from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;

do $$
begin
  begin
    alter publication supabase_realtime add table public.online_games;
  exception when duplicate_object then null;
            when undefined_object then raise notice 'supabase_realtime publication missing; enable Realtime for online_games in the dashboard';
  end;
  begin
    alter publication supabase_realtime add table public.mm_queue;
  exception when duplicate_object then null;
            when undefined_object then null;
  end;
end $$;
