-- Chess rules for server-side move validation (no extensions).
-- Square index: 0 = a1 … 63 = h8. Board string is 64 FEN letters, '.' empty.
-- chess_push returns the resulting FEN, or NULL when the move is illegal.
-- chess_apply adds mate / draw detection. Threefold uses p_hist (position keys
-- "placement side castling ep", including the position before this move).

create or replace function public.chess_attacked(b text, sq int, by_white boolean)
returns boolean
language plpgsql
immutable
as $$
declare
  f int := sq % 8;
  r int := sq / 8;
  df int;
  dr int;
  nf int;
  nr int;
  p text;
  knight int[] := array[1,2, 2,1, 1,-2, 2,-1, -1,2, -2,1, -1,-2, -2,-1];
  kingd int[] := array[1,0, -1,0, 0,1, 0,-1, 1,1, 1,-1, -1,1, -1,-1];
  i int;
  want_r text;
  want_b text;
  want_q text;
begin
  if by_white then
    if r > 0 and f > 0 and substr(b, (r - 1) * 8 + (f - 1) + 1, 1) = 'P' then return true; end if;
    if r > 0 and f < 7 and substr(b, (r - 1) * 8 + (f + 1) + 1, 1) = 'P' then return true; end if;
    want_r := 'R'; want_b := 'B'; want_q := 'Q';
  else
    if r < 7 and f > 0 and substr(b, (r + 1) * 8 + (f - 1) + 1, 1) = 'p' then return true; end if;
    if r < 7 and f < 7 and substr(b, (r + 1) * 8 + (f + 1) + 1, 1) = 'p' then return true; end if;
    want_r := 'r'; want_b := 'b'; want_q := 'q';
  end if;
  for i in 0..7 loop
    nf := f + knight[i * 2 + 1];
    nr := r + knight[i * 2 + 2];
    if nf between 0 and 7 and nr between 0 and 7 then
      p := substr(b, nr * 8 + nf + 1, 1);
      if (by_white and p = 'N') or (not by_white and p = 'n') then return true; end if;
    end if;
  end loop;
  for i in 0..7 loop
    nf := f + kingd[i * 2 + 1];
    nr := r + kingd[i * 2 + 2];
    if nf between 0 and 7 and nr between 0 and 7 then
      p := substr(b, nr * 8 + nf + 1, 1);
      if (by_white and p = 'K') or (not by_white and p = 'k') then return true; end if;
    end if;
  end loop;
  for i in 0..7 loop
    df := kingd[i * 2 + 1];
    dr := kingd[i * 2 + 2];
    nf := f + df;
    nr := r + dr;
    while nf between 0 and 7 and nr between 0 and 7 loop
      p := substr(b, nr * 8 + nf + 1, 1);
      if p <> '.' then
        if p = want_q or ((df = 0 or dr = 0) and p = want_r) or ((df <> 0 and dr <> 0) and p = want_b) then
          return true;
        end if;
        exit;
      end if;
      nf := nf + df;
      nr := nr + dr;
    end loop;
  end loop;
  return false;
end;
$$;

create or replace function public.chess_board(p_fen text)
returns text
language plpgsql
immutable
as $$
declare
  placement text := split_part(p_fen, ' ', 1);
  b text := repeat('.', 64);
  r int := 7;
  f int := 0;
  i int;
  ch text;
begin
  for i in 1..length(placement) loop
    ch := substr(placement, i, 1);
    if ch = '/' then
      if f <> 8 then return null; end if;
      r := r - 1;
      f := 0;
    elsif ch ~ '[1-8]' then
      f := f + ch::int;
    elsif ch ~ '[prnbqkPRNBQK]' then
      if f > 7 or r < 0 then return null; end if;
      b := overlay(b placing ch from (r * 8 + f) + 1 for 1);
      f := f + 1;
    else
      return null;
    end if;
  end loop;
  if f <> 8 or r <> 0 then return null; end if;
  return b;
end;
$$;

create or replace function public.chess_placement(b text)
returns text
language plpgsql
immutable
as $$
declare
  res text := '';
  r int;
  f int;
  empty int;
  ch text;
begin
  for r in reverse 7..0 loop
    empty := 0;
    for f in 0..7 loop
      ch := substr(b, r * 8 + f + 1, 1);
      if ch = '.' then
        empty := empty + 1;
      else
        if empty > 0 then res := res || empty::text; empty := 0; end if;
        res := res || ch;
      end if;
    end loop;
    if empty > 0 then res := res || empty::text; end if;
    if r > 0 then res := res || '/'; end if;
  end loop;
  return res;
end;
$$;

create or replace function public.chess_push(p_fen text, p_uci text)
returns text
language plpgsql
immutable
as $$
declare
  parts text[];
  b text;
  turn text;
  castle text;
  ep text;
  half int;
  fullm int;
  uci text := lower(trim(p_uci));
  ff int; fr int; tf int; tr int;
  fs int; ts int;
  pc text; dest text; promo text;
  white boolean;
  df int; dr int;
  nf int; nr int;
  stepf int; stepr int;
  captured boolean := false;
  is_ep boolean := false;
  rook_from int := -1;
  rook_to int := -1;
  new_castle text;
  new_ep text := '-';
  new_half int;
  new_full int;
  ksq int;
  ep_sq int := -1;
begin
  if uci is null or uci !~ '^[a-h][1-8][a-h][1-8][qrbn]?$' then return null; end if;
  parts := regexp_split_to_array(trim(p_fen), '\s+');
  if parts is null or array_length(parts, 1) < 4 then return null; end if;
  b := public.chess_board(parts[1]);
  if b is null then return null; end if;
  turn := parts[2];
  castle := parts[3];
  ep := parts[4];
  half := case when array_length(parts, 1) >= 5 and parts[5] ~ '^[0-9]+$' then parts[5]::int else 0 end;
  fullm := case when array_length(parts, 1) >= 6 and parts[6] ~ '^[0-9]+$' then parts[6]::int else 1 end;
  if turn not in ('w', 'b') then return null; end if;
  if ep <> '-' then
    ep_sq := (ascii(substr(ep, 1, 1)) - 97) + (ascii(substr(ep, 2, 1)) - 49) * 8;
  end if;
  ff := ascii(substr(uci, 1, 1)) - 97;
  fr := ascii(substr(uci, 2, 1)) - 49;
  tf := ascii(substr(uci, 3, 1)) - 97;
  tr := ascii(substr(uci, 4, 1)) - 49;
  promo := case when length(uci) = 5 then upper(substr(uci, 5, 1)) else '' end;
  if promo <> '' and promo not in ('Q', 'R', 'B', 'N') then return null; end if;
  fs := fr * 8 + ff;
  ts := tr * 8 + tf;
  if fs = ts then return null; end if;
  pc := substr(b, fs + 1, 1);
  dest := substr(b, ts + 1, 1);
  if pc = '.' then return null; end if;
  white := turn = 'w';
  if white and pc <> upper(pc) then return null; end if;
  if not white and (pc = upper(pc)) then return null; end if;
  if dest <> '.' and white and dest = upper(dest) then return null; end if;
  if dest <> '.' and not white and dest <> upper(dest) then return null; end if;
  df := tf - ff;
  dr := tr - fr;

  if lower(pc) = 'p' then
    if promo <> '' and ((white and tr <> 7) or (not white and tr <> 0)) then return null; end if;
    if white then
      if df = 0 and dr = 1 and dest = '.' then
        null;
      elsif df = 0 and dr = 2 and fr = 1 and dest = '.' and substr(b, (fr + 1) * 8 + ff + 1, 1) = '.' then
        new_ep := chr(97 + ff) || chr(49 + fr + 1);
      elsif abs(df) = 1 and dr = 1 and dest <> '.' then
        captured := true;
      elsif abs(df) = 1 and dr = 1 and dest = '.' and ts = ep_sq and substr(b, (tr - 1) * 8 + tf + 1, 1) = 'p' then
        is_ep := true; captured := true;
      else
        return null;
      end if;
      if tr = 7 and promo = '' then return null; end if;
    else
      if df = 0 and dr = -1 and dest = '.' then
        null;
      elsif df = 0 and dr = -2 and fr = 6 and dest = '.' and substr(b, (fr - 1) * 8 + ff + 1, 1) = '.' then
        new_ep := chr(97 + ff) || chr(49 + fr - 1);
      elsif abs(df) = 1 and dr = -1 and dest <> '.' then
        captured := true;
      elsif abs(df) = 1 and dr = -1 and dest = '.' and ts = ep_sq and substr(b, (tr + 1) * 8 + tf + 1, 1) = 'P' then
        is_ep := true; captured := true;
      else
        return null;
      end if;
      if tr = 0 and promo = '' then return null; end if;
    end if;
  elsif lower(pc) = 'n' then
    if promo <> '' then return null; end if;
    if not ((abs(df) = 1 and abs(dr) = 2) or (abs(df) = 2 and abs(dr) = 1)) then return null; end if;
  elsif lower(pc) = 'k' then
    if promo <> '' then return null; end if;
    if abs(df) <= 1 and abs(dr) <= 1 then
      null;
    elsif white and fs = 4 and ts = 6 and castle like '%K%'
      and substr(b, 6, 1) = '.' and substr(b, 7, 1) = '.' and substr(b, 8, 1) = 'R'
      and not public.chess_attacked(b, 4, false)
      and not public.chess_attacked(b, 5, false)
      and not public.chess_attacked(b, 6, false) then
      rook_from := 7; rook_to := 5;
    elsif white and fs = 4 and ts = 2 and castle like '%Q%'
      and substr(b, 2, 1) = '.' and substr(b, 3, 1) = '.' and substr(b, 4, 1) = '.' and substr(b, 1, 1) = 'R'
      and not public.chess_attacked(b, 4, false)
      and not public.chess_attacked(b, 3, false)
      and not public.chess_attacked(b, 2, false) then
      rook_from := 0; rook_to := 3;
    elsif not white and fs = 60 and ts = 62 and castle like '%k%'
      and substr(b, 62, 1) = '.' and substr(b, 63, 1) = '.' and substr(b, 64, 1) = 'r'
      and not public.chess_attacked(b, 60, true)
      and not public.chess_attacked(b, 61, true)
      and not public.chess_attacked(b, 62, true) then
      rook_from := 63; rook_to := 61;
    elsif not white and fs = 60 and ts = 58 and castle like '%q%'
      and substr(b, 58, 1) = '.' and substr(b, 59, 1) = '.' and substr(b, 60, 1) = '.' and substr(b, 57, 1) = 'r'
      and not public.chess_attacked(b, 60, true)
      and not public.chess_attacked(b, 59, true)
      and not public.chess_attacked(b, 58, true) then
      rook_from := 56; rook_to := 59;
    else
      return null;
    end if;
  else
    if promo <> '' then return null; end if;
    if df = 0 and dr = 0 then return null; end if;
    if lower(pc) = 'r' and not (df = 0 or dr = 0) then return null; end if;
    if lower(pc) = 'b' and abs(df) <> abs(dr) then return null; end if;
    if lower(pc) = 'q' and not (df = 0 or dr = 0 or abs(df) = abs(dr)) then return null; end if;
    if lower(pc) not in ('r', 'b', 'q') then return null; end if;
    stepf := sign(df); stepr := sign(dr);
    nf := ff + stepf; nr := fr + stepr;
    while nf <> tf or nr <> tr loop
      if substr(b, nr * 8 + nf + 1, 1) <> '.' then return null; end if;
      nf := nf + stepf; nr := nr + stepr;
    end loop;
    if dest <> '.' then captured := true; end if;
  end if;

  if dest <> '.' and lower(pc) <> 'p' and lower(pc) <> 'k' then captured := true; end if;
  if dest <> '.' and lower(pc) = 'n' then captured := true; end if;
  if dest <> '.' and lower(pc) = 'k' and rook_from < 0 then captured := true; end if;

  b := overlay(b placing '.' from fs + 1 for 1);
  if is_ep then
    if white then b := overlay(b placing '.' from (tr - 1) * 8 + tf + 1 for 1);
    else b := overlay(b placing '.' from (tr + 1) * 8 + tf + 1 for 1);
    end if;
  end if;
  if rook_from >= 0 then
    b := overlay(b placing '.' from rook_from + 1 for 1);
    b := overlay(b placing (case when white then 'R' else 'r' end) from rook_to + 1 for 1);
  end if;
  if lower(pc) = 'p' and ((white and tr = 7) or (not white and tr = 0)) then
    b := overlay(b placing (case when white then promo else lower(promo) end) from ts + 1 for 1);
  else
    b := overlay(b placing pc from ts + 1 for 1);
  end if;

  ksq := position((case when white then 'K' else 'k' end) in b) - 1;
  if ksq < 0 or public.chess_attacked(b, ksq, not white) then return null; end if;

  new_castle := castle;
  if new_castle <> '-' then
    if fs = 4 or ts = 4 then new_castle := translate(new_castle, 'KQ', ''); end if;
    if fs = 7 or ts = 7 then new_castle := translate(new_castle, 'K', ''); end if;
    if fs = 0 or ts = 0 then new_castle := translate(new_castle, 'Q', ''); end if;
    if fs = 60 or ts = 60 then new_castle := translate(new_castle, 'kq', ''); end if;
    if fs = 63 or ts = 63 then new_castle := translate(new_castle, 'k', ''); end if;
    if fs = 56 or ts = 56 then new_castle := translate(new_castle, 'q', ''); end if;
    new_castle := regexp_replace(
      (case when new_castle like '%K%' then 'K' else '' end) ||
      (case when new_castle like '%Q%' then 'Q' else '' end) ||
      (case when new_castle like '%k%' then 'k' else '' end) ||
      (case when new_castle like '%q%' then 'q' else '' end),
      '^$', '-');
  end if;

  if captured or is_ep or lower(pc) = 'p' then new_half := 0; else new_half := half + 1; end if;
  new_full := fullm + (case when turn = 'b' then 1 else 0 end);
  return public.chess_placement(b) || ' ' || (case when turn = 'w' then 'b' else 'w' end)
    || ' ' || new_castle || ' ' || new_ep || ' ' || new_half || ' ' || new_full;
end;
$$;

create or replace function public.chess_in_check(p_fen text)
returns boolean
language plpgsql
immutable
as $$
declare
  b text := public.chess_board(split_part(p_fen, ' ', 1));
  turn text := split_part(p_fen, ' ', 2);
  ksq int;
begin
  if b is null then return false; end if;
  ksq := position((case when turn = 'w' then 'K' else 'k' end) in b) - 1;
  if ksq < 0 then return false; end if;
  return public.chess_attacked(b, ksq, turn = 'b');
end;
$$;

create or replace function public.chess_has_move(p_fen text)
returns boolean
language plpgsql
immutable
as $$
declare
  b text := public.chess_board(split_part(p_fen, ' ', 1));
  turn text := split_part(p_fen, ' ', 2);
  white boolean;
  sq int; f int; r int; pc text;
  df int; dr int; nf int; nr int; i int;
  dirs int[];
  uci text;
  promo text;
  function_ok text;
begin
  if b is null then return false; end if;
  white := turn = 'w';
  for sq in 0..63 loop
    pc := substr(b, sq + 1, 1);
    if pc = '.' then continue; end if;
    if white and pc <> upper(pc) then continue; end if;
    if not white and pc = upper(pc) then continue; end if;
    f := sq % 8; r := sq / 8;
    if lower(pc) = 'p' then
      dr := case when white then 1 else -1 end;
      nr := r + dr;
      if nr between 0 and 7 then
        if substr(b, nr * 8 + f + 1, 1) = '.' then
          if (white and nr = 7) or (not white and nr = 0) then
            foreach promo in array array['q','r','b','n'] loop
              if public.chess_push(p_fen, chr(97+f)||(r+1)::text||chr(97+f)||(nr+1)::text||promo) is not null then return true; end if;
            end loop;
          elsif public.chess_push(p_fen, chr(97+f)||(r+1)::text||chr(97+f)||(nr+1)::text) is not null then return true; end if;
          if (white and r = 1) or (not white and r = 6) then
            if public.chess_push(p_fen, chr(97+f)||(r+1)::text||chr(97+f)||(r+2*dr+1)::text) is not null then return true; end if;
          end if;
        end if;
        if f > 0 and public.chess_push(p_fen, chr(97+f)||(r+1)::text||chr(96+f)||(nr+1)::text||case when (white and nr=7) or (not white and nr=0) then 'q' else '' end) is not null then return true; end if;
        if f < 7 and public.chess_push(p_fen, chr(97+f)||(r+1)::text||chr(98+f)||(nr+1)::text||case when (white and nr=7) or (not white and nr=0) then 'q' else '' end) is not null then return true; end if;
      end if;
    elsif lower(pc) = 'n' then
      dirs := array[1,2, 2,1, 1,-2, 2,-1, -1,2, -2,1, -1,-2, -2,-1];
      for i in 0..7 loop
        nf := f + dirs[i*2+1]; nr := r + dirs[i*2+2];
        if nf between 0 and 7 and nr between 0 and 7 then
          if public.chess_push(p_fen, chr(97+f)||(r+1)::text||chr(97+nf)||(nr+1)::text) is not null then return true; end if;
        end if;
      end loop;
    elsif lower(pc) = 'k' then
      for df in -1..1 loop
        for dr in -1..1 loop
          if df = 0 and dr = 0 then continue; end if;
          nf := f + df; nr := r + dr;
          if nf between 0 and 7 and nr between 0 and 7 then
            if public.chess_push(p_fen, chr(97+f)||(r+1)::text||chr(97+nf)||(nr+1)::text) is not null then return true; end if;
          end if;
        end loop;
      end loop;
      if white and sq = 4 then
        if public.chess_push(p_fen, 'e1g1') is not null then return true; end if;
        if public.chess_push(p_fen, 'e1c1') is not null then return true; end if;
      elsif not white and sq = 60 then
        if public.chess_push(p_fen, 'e8g8') is not null then return true; end if;
        if public.chess_push(p_fen, 'e8c8') is not null then return true; end if;
      end if;
    else
      if lower(pc) = 'r' then dirs := array[1,0, -1,0, 0,1, 0,-1];
      elsif lower(pc) = 'b' then dirs := array[1,1, 1,-1, -1,1, -1,-1];
      else dirs := array[1,0, -1,0, 0,1, 0,-1, 1,1, 1,-1, -1,1, -1,-1];
      end if;
      for i in 0..(array_length(dirs,1)/2 - 1) loop
        df := dirs[i*2+1]; dr := dirs[i*2+2];
        nf := f + df; nr := r + dr;
        while nf between 0 and 7 and nr between 0 and 7 loop
          if public.chess_push(p_fen, chr(97+f)||(r+1)::text||chr(97+nf)||(nr+1)::text) is not null then return true; end if;
          exit when substr(b, nr*8+nf+1, 1) <> '.';
          nf := nf + df; nr := nr + dr;
        end loop;
      end loop;
    end if;
  end loop;
  return false;
end;
$$;

create or replace function public.chess_insufficient(p_fen text)
returns boolean
language plpgsql
immutable
as $$
declare
  b text := public.chess_board(split_part(p_fen, ' ', 1));
  i int;
  p text;
  n int := 0;
  bishops int := 0;
  minors int := 0;
  other int := 0;
  bsum int := 0;
  col int;
begin
  if b is null then return false; end if;
  for i in 0..63 loop
    p := lower(substr(b, i + 1, 1));
    if p = '.' or p = 'k' then continue; end if;
    n := n + 1;
    if p = 'b' then
      bishops := bishops + 1;
      col := ((i % 8) + (i / 8)) % 2;
      bsum := bsum + col;
    elsif p = 'n' then
      minors := minors + 1;
    else
      other := other + 1;
    end if;
  end loop;
  if other > 0 then return false; end if;
  if n = 0 then return true; end if;                         -- K vs K
  if n = 1 and (bishops = 1 or minors = 1) then return true; end if; -- K+N or K+B vs K
  if minors = 0 and bishops = n and (bsum = 0 or bsum = bishops) then return true; end if;
  return false;
end;
$$;

create or replace function public.chess_apply(p_fen text, p_uci text, p_hist jsonb default '[]'::jsonb)
returns jsonb
language plpgsql
immutable
as $$
declare
  nf text := public.chess_push(p_fen, p_uci);
  key text;
  reps int;
  side text;
  winner text;
begin
  if nf is null then
    return jsonb_build_object('ok', false, 'error', 'illegal');
  end if;
  key := split_part(nf,' ',1)||' '||split_part(nf,' ',2)||' '||split_part(nf,' ',3)||' '||split_part(nf,' ',4);
  side := split_part(nf, ' ', 2);
  if not public.chess_has_move(nf) then
    if public.chess_in_check(nf) then
      winner := case when side = 'w' then 'b' else 'w' end;
      return jsonb_build_object('ok', true, 'fen', nf, 'key', key, 'over', true, 'winner', winner,
        'result', case when winner = 'w' then '1-0' else '0-1' end, 'reason', 'checkmate');
    end if;
    return jsonb_build_object('ok', true, 'fen', nf, 'key', key, 'over', true, 'winner', null, 'result', '1/2-1/2', 'reason', 'stalemate');
  end if;
  if public.chess_insufficient(nf) then
    return jsonb_build_object('ok', true, 'fen', nf, 'key', key, 'over', true, 'winner', null, 'result', '1/2-1/2', 'reason', 'insufficient');
  end if;
  select count(*) into reps from jsonb_array_elements_text(coalesce(p_hist, '[]'::jsonb) || jsonb_build_array(key)) as t(v) where v = key;
  if reps >= 3 then
    return jsonb_build_object('ok', true, 'fen', nf, 'key', key, 'over', true, 'winner', null, 'result', '1/2-1/2', 'reason', 'threefold');
  end if;
  if split_part(nf, ' ', 5)::int >= 100 then
    return jsonb_build_object('ok', true, 'fen', nf, 'key', key, 'over', true, 'winner', null, 'result', '1/2-1/2', 'reason', 'fifty');
  end if;
  return jsonb_build_object('ok', true, 'fen', nf, 'key', key, 'over', false);
end;
$$;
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
