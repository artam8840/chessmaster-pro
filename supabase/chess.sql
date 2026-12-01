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
