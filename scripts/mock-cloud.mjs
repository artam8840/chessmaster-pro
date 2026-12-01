/* In-memory Supabase stand-in for tests and for trying the site without a project.
   Speaks the small slice of GoTrue + PostgREST + a tiny websocket that the app uses.
   Start: RECONNECT_MS=1500 node scripts/mock-cloud.mjs */
import { createServer } from 'http';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { createRequire } from 'module';
const Chess = createRequire(import.meta.url)('../vendor/chess/chess.js').Chess;

const PORT = Number(process.env.PORT || 8799);
const RECONNECT_MS = Number(process.env.RECONNECT_MS || 20000);
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const users = new Map();
const tokens = new Map();
const profiles = new Map();
const saved = [];
const queue = new Map();
const games = new Map();
const invites = new Map();
const sockets = new Set();
const health = { delay: 0, down: false };

const catOf = base => base < 180 ? 'bullet' : base < 600 ? 'blitz' : 'rapid';
const ratingOf = (data, cat) => (data && data.ratings && data.ratings[cat] && data.ratings[cat].elo) || (cat === 'puzzles' ? 1200 : 1500);
function parseTc(tc) {
  const m = /^(\d{1,5})\+(\d{1,3})$/.exec(tc || '');
  if (!m) return null;
  const base = +m[1], inc = +m[2];
  if (base < 30 || base > 3600 || inc < 0 || inc > 60) return null;
  return { base, inc };
}
function applyElo(data, cat, opp, score) {
  data = JSON.parse(JSON.stringify(data || {}));
  data.ratings = data.ratings || {};
  const start = cat === 'puzzles' ? 1200 : 1500;
  const r = Object.assign({ elo: start, peak: start, games: 0, wins: 0, delta: 0, rd: 350, vol: 0.06, history: [start], scale: 2 }, data.ratings[cat] || {});
  const old = r.elo;
  const K = r.games < 20 ? 40 : r.elo >= 2000 ? 16 : 24;
  let delta = Math.round(K * (score - 1 / (1 + 10 ** ((opp - r.elo) / 400))));
  if (score === 1 && delta < 1) delta = 1;
  if (score === 0 && delta > -1) delta = -1;
  r.elo = Math.max(100, r.elo + delta); r.peak = Math.max(r.peak || r.elo, r.elo); r.delta = r.elo - old; r.games++;
  if (score === 1) r.wins++;
  r.history = (r.history || []).concat(r.elo).slice(-60);
  data.ratings[cat] = r;
  return data;
}
function canMate(fen, color) {
  const place = fen.split(' ')[0]; let n = 0, b = 0, other = 0;
  for (const ch of place) {
    if (!/[a-zA-Z]/.test(ch)) continue;
    if ((color === 'w') !== (ch === ch.toUpperCase())) continue;
    const p = ch.toLowerCase();
    if (p === 'k') continue;
    if (p === 'n') n++; else if (p === 'b') b++; else other++;
  }
  return other > 0 || n + b >= 2;
}
function replay(g) {
  const c = new Chess();
  for (const u of g.moves) {
    const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });
    if (!m) return null;
  }
  return c;
}
function statusOf(c) {
  if (c.in_checkmate()) { const w = c.turn() === 'w' ? 'b' : 'w'; return { over: true, winner: w, result: w === 'w' ? '1-0' : '0-1', reason: 'checkmate' }; }
  if (c.in_stalemate()) return { over: true, winner: null, result: '1/2-1/2', reason: 'stalemate' };
  if (c.insufficient_material()) return { over: true, winner: null, result: '1/2-1/2', reason: 'insufficient' };
  if (c.in_threefold_repetition()) return { over: true, winner: null, result: '1/2-1/2', reason: 'threefold' };
  if (c.in_draw()) return { over: true, winner: null, result: '1/2-1/2', reason: 'fifty' };
  return { over: false };
}
function gameJson(g, uid) {
  const you = uid === g.whiteId ? 'w' : uid === g.blackId ? 'b' : null;
  return {
    id: g.id, status: g.status, fen: g.fen, moves: g.moves,
    whiteId: g.whiteId, blackId: g.blackId, whiteName: g.whiteName, blackName: g.blackName,
    whiteRating: g.whiteRating, blackRating: g.blackRating, you,
    tcBase: g.tcBase, tcInc: g.tcInc, cat: g.cat,
    whiteClockMs: g.whiteClockMs, blackClockMs: g.blackClockMs,
    turnStartedAt: new Date(g.turnStartedAt).toISOString(), serverNow: new Date().toISOString(),
    drawOffer: g.drawOffer, result: g.result || null, reason: g.reason || null, winner: g.winner || null,
    version: g.version, rated: g.rated, rematchId: g.rematchId || null,
    whiteDelta: g.whiteDelta ?? null, blackDelta: g.blackDelta ?? null,
    whiteSeen: new Date(g.whiteSeen).toISOString(), blackSeen: new Date(g.blackSeen).toISOString(),
    createdAt: new Date(g.createdAt).toISOString()
  };
}
function finish(g, result, reason, winner) {
  if (g.status !== 'active') return g;
  g.status = 'finished'; g.result = result; g.reason = reason; g.winner = winner; g.version++; g.drawOffer = null;
  if (g.rated) {
    const sw = winner == null ? 0.5 : winner === 'w' ? 1 : 0;
    const wp = profiles.get(g.whiteId), bp = profiles.get(g.blackId);
    wp.data = applyElo(wp.data, g.cat, g.blackRating, sw);
    bp.data = applyElo(bp.data, g.cat, g.whiteRating, 1 - sw);
    g.whiteDelta = wp.data.ratings[g.cat].delta;
    g.blackDelta = bp.data.ratings[g.cat].delta;
    wp.ratings = Object.assign({}, wp.ratings, { [g.cat]: wp.data.ratings[g.cat].elo });
    bp.ratings = Object.assign({}, bp.ratings, { [g.cat]: bp.data.ratings[g.cat].elo });
  }
  const tc = (g.tcBase % 60 === 0 ? g.tcBase / 60 : g.tcBase + 's') + '+' + g.tcInc;
  const moves = Math.ceil(g.moves.length / 2);
  const date = new Date().toISOString().slice(0, 10);
  const put = (uid, rec) => { if (!saved.some(s => s.user_id === uid && s.id === g.id)) saved.push({ user_id: uid, id: g.id, record: rec, created_at: new Date().toISOString() }); };
  put(g.whiteId, { id: g.id, opp: `${g.blackName} (${g.blackRating})`, res: winner == null ? 'D' : winner === 'w' ? 'W' : 'L', side: 'w', tc, cat: g.cat, delta: g.whiteDelta ?? null, date, moves, pgn: '', online: true });
  put(g.blackId, { id: g.id, opp: `${g.whiteName} (${g.whiteRating})`, res: winner == null ? 'D' : winner === 'b' ? 'W' : 'L', side: 'b', tc, cat: g.cat, delta: g.blackDelta ?? null, date, moves, pgn: '', online: true });
  poke();
  return g;
}
function newGame(whiteId, blackId, base, inc, rated) {
  const cat = catOf(base);
  const wp = profiles.get(whiteId), bp = profiles.get(blackId);
  const g = {
    id: randomUUID(), whiteId, blackId,
    whiteName: wp.display_name, blackName: bp.display_name,
    whiteRating: ratingOf(wp.data, cat), blackRating: ratingOf(bp.data, cat),
    tcBase: base, tcInc: inc, cat, fen: START, moves: [], status: 'active',
    whiteClockMs: base * 1000, blackClockMs: base * 1000, turnStartedAt: Date.now(),
    drawOffer: null, drawPly: -99, rematchW: false, rematchB: false, rematchId: null,
    whiteSeen: Date.now(), blackSeen: Date.now(), rated, version: 1,
    whiteDelta: null, blackDelta: null, createdAt: Date.now()
  };
  games.set(g.id, g); poke(); return g;
}
function activeGame(uid) {
  for (const g of games.values()) if (g.status === 'active' && (g.whiteId === uid || g.blackId === uid)) return g;
  return null;
}
function sideOf(g, uid) { return g.whiteId === uid ? 'w' : g.blackId === uid ? 'b' : null; }
function poke() {
  const payload = Buffer.from(JSON.stringify({ event: 'postgres_changes' }));
  for (const s of sockets) { try { sendFrame(s, payload); } catch (_) { sockets.delete(s); } }
}

function userPublic(u) { return { id: u.id, email: u.email, created_at: u.created, user_metadata: u.meta }; }
function issue(u) {
  const access = randomBytes(16).toString('hex'), refresh = randomBytes(16).toString('hex');
  tokens.set(access, { uid: u.id, kind: 'access' });
  tokens.set(refresh, { uid: u.id, kind: 'refresh' });
  return { access_token: access, refresh_token: refresh, expires_in: 3600, token_type: 'bearer', user: userPublic(u) };
}
function authUser(req) {
  const h = req.headers.authorization || '';
  const tok = h.replace(/^Bearer\s+/i, '');
  const row = tokens.get(tok);
  if (!row || row.kind !== 'access') return null;
  return users.get(row.uid) || null;
}

function send(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'content-type': 'application/json',
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
    'access-control-expose-headers': '*'
  });
  res.end(body);
}
function readBody(req) {
  return new Promise(resolve => { const chunks = []; req.on('data', c => chunks.push(c)); req.on('end', () => { const t = Buffer.concat(chunks).toString('utf8'); try { resolve(t ? JSON.parse(t) : {}); } catch (_) { resolve({}); } }); });
}

const rpc = {
  username_available({ p_name }) {
    const u = String(p_name || '');
    if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{2,19}$/.test(u)) return false;
    if (['guest', 'admin', 'chessmaster'].includes(u.toLowerCase())) return false;
    for (const p of profiles.values()) if (p.username_lower === u.toLowerCase()) return false;
    return true;
  },
  join_queue(args, uid) {
    const existing = activeGame(uid);
    if (existing) return { ok: true, status: 'paired', game_id: existing.id };
    const tc = parseTc(args.p_tc);
    if (!tc) return { ok: false, error: 'tc' };
    const me = profiles.get(uid);
    let opp = null, oldest = Infinity;
    for (const [id, row] of queue) {
      if (id !== uid && row.status === 'waiting' && row.tc === args.p_tc && row.enqueued_at < oldest) { opp = id; oldest = row.enqueued_at; }
    }
    if (!opp) {
      queue.set(uid, { tc: args.p_tc, rating: ratingOf(me.data, catOf(tc.base)), status: 'waiting', game_id: null, enqueued_at: Date.now() });
      return { ok: true, status: 'waiting' };
    }
    const white = Math.random() < 0.5 ? uid : opp;
    const black = white === uid ? opp : uid;
    const g = newGame(white, black, tc.base, tc.inc, true);
    queue.set(uid, { tc: args.p_tc, status: 'paired', game_id: g.id, enqueued_at: Date.now(), rating: 0 });
    queue.set(opp, { tc: args.p_tc, status: 'paired', game_id: g.id, enqueued_at: Date.now(), rating: 0 });
    return { ok: true, status: 'paired', game_id: g.id };
  },
  cancel_queue(_a, uid) { const row = queue.get(uid); if (row && row.status === 'waiting') queue.delete(uid); return { ok: true }; },
  my_active_game(_a, uid) { const g = activeGame(uid); return { ok: true, game: g ? gameJson(g, uid) : null }; },
  create_friend_invite(args, uid) {
    const tc = parseTc(args.p_tc); if (!tc) return { ok: false, error: 'tc' };
    const code = randomBytes(4).toString('hex');
    invites.set(code, { code, hostId: uid, tc: args.p_tc, gameId: null });
    return { ok: true, code };
  },
  join_friend_invite(args, uid) {
    const inv = invites.get(String(args.p_code || '').trim().toLowerCase());
    if (!inv) return { ok: false, error: 'invite' };
    if (inv.gameId) return { ok: true, status: 'paired', game_id: inv.gameId };
    if (inv.hostId === uid) return { ok: true, status: 'waiting', code: inv.code };
    const tc = parseTc(inv.tc);
    const white = Math.random() < 0.5 ? inv.hostId : uid;
    const g = newGame(white, white === uid ? inv.hostId : uid, tc.base, tc.inc, false);
    inv.gameId = g.id;
    return { ok: true, status: 'paired', game_id: g.id };
  },
  friend_status(args, uid) {
    const inv = invites.get(String(args.p_code || '').trim().toLowerCase());
    if (!inv || inv.hostId !== uid) return { ok: false, error: 'invite' };
    if (!inv.gameId) return { ok: true, status: 'waiting', code: inv.code };
    return { ok: true, status: 'paired', game_id: inv.gameId };
  },
  fetch_game(args, uid) {
    const g = games.get(args.p_game);
    if (!g) return { ok: false, error: 'missing' };
    if (sideOf(g, uid) == null) return { ok: false, error: 'not_player' };
    return { ok: true, game: gameJson(g, uid) };
  },
  play_move(args, uid) {
    const g = games.get(args.p_game);
    if (!g) return { ok: false, error: 'missing' };
    const side = sideOf(g, uid);
    if (!side) return { ok: false, error: 'not_player' };
    if (g.status !== 'active') return { ok: false, error: 'finished', game: gameJson(g, uid) };
    if (g.fen.split(' ')[1] !== side) return { ok: false, error: 'turn', game: gameJson(g, uid) };
    const now = Date.now();
    let wms = g.whiteClockMs, bms = g.blackClockMs;
    if (g.tcBase > 0) {
      const elapsed = Math.max(0, now - g.turnStartedAt);
      if (side === 'w') wms -= elapsed; else bms -= elapsed;
      const left = side === 'w' ? wms : bms;
      if (left < 0) {
        g.whiteClockMs = Math.max(0, wms); g.blackClockMs = Math.max(0, bms);
        const opp = side === 'w' ? 'b' : 'w';
        if (canMate(g.fen, opp)) finish(g, side === 'w' ? '0-1' : '1-0', 'timeout', opp);
        else finish(g, '1/2-1/2', 'timeoutvsinsufficient', null);
        return { ok: false, error: 'timeout', game: gameJson(g, uid) };
      }
    }
    const c = replay(g);
    const uci = String(args.p_uci || '').toLowerCase();
    const mv = c && c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined });
    if (!mv) return { ok: false, error: 'illegal', game: gameJson(g, uid) };
    if (g.tcBase > 0) { if (side === 'w') wms += g.tcInc * 1000; else bms += g.tcInc * 1000; }
    g.whiteClockMs = wms; g.blackClockMs = bms;
    g.fen = c.fen(); g.moves.push(uci); g.turnStartedAt = now; g.version++; g.drawOffer = null;
    if (side === 'w') g.whiteSeen = now; else g.blackSeen = now;
    const st = statusOf(c);
    if (st.over) finish(g, st.result, st.reason, st.winner);
    else poke();
    return { ok: true, game: gameJson(g, uid) };
  },
  resign_game(args, uid) {
    const g = games.get(args.p_game); if (!g) return { ok: false, error: 'missing' };
    const side = sideOf(g, uid); if (!side) return { ok: false, error: 'not_player' };
    if (g.status === 'active') finish(g, side === 'w' ? '0-1' : '1-0', 'resign', side === 'w' ? 'b' : 'w');
    return { ok: true, game: gameJson(g, uid) };
  },
  offer_draw(args, uid) {
    const g = games.get(args.p_game); if (!g) return { ok: false, error: 'missing' };
    if (!sideOf(g, uid)) return { ok: false, error: 'not_player' };
    if (g.status !== 'active') return { ok: true, game: gameJson(g, uid) };
    const ply = g.moves.length;
    if (g.drawOffer && g.drawOffer !== uid) { finish(g, '1/2-1/2', 'agreement', null); return { ok: true, accepted: true, game: gameJson(g, uid) }; }
    if (ply - g.drawPly < 6) return { ok: false, error: 'soon', game: gameJson(g, uid) };
    g.drawOffer = uid; g.drawPly = ply; g.version++; poke();
    return { ok: true, offered: true, game: gameJson(g, uid) };
  },
  respond_draw(args, uid) {
    const g = games.get(args.p_game); if (!g) return { ok: false, error: 'missing' };
    if (!sideOf(g, uid)) return { ok: false, error: 'not_player' };
    if (g.status !== 'active') return { ok: true, game: gameJson(g, uid) };
    if (!g.drawOffer || g.drawOffer === uid) return { ok: false, error: 'no_offer', game: gameJson(g, uid) };
    if (args.p_accept) finish(g, '1/2-1/2', 'agreement', null);
    else { g.drawOffer = null; g.version++; poke(); }
    return { ok: true, game: gameJson(g, uid) };
  },
  heartbeat(args, uid) {
    const g = games.get(args.p_game); if (!g) return { ok: false, error: 'missing' };
    const side = sideOf(g, uid); if (!side) return { ok: false, error: 'not_player' };
    if (g.status === 'active') {
      const now = Date.now();
      if (side === 'w') g.whiteSeen = now; else g.blackSeen = now;
      const oppSeen = side === 'w' ? g.blackSeen : g.whiteSeen;
      // seen was just overwritten for us; opponent's stamp is the previous one. Re-read before overwrite:
      if (oppSeen < now - RECONNECT_MS) finish(g, side === 'w' ? '1-0' : '0-1', 'abandon', side);
      else if (g.tcBase > 0 && g.status === 'active') {
        const elapsed = Math.max(0, now - g.turnStartedAt);
        const turn = g.fen.split(' ')[1];
        if (turn === 'w' && g.whiteClockMs - elapsed < 0) {
          if (canMate(g.fen, 'b')) finish(g, '0-1', 'timeout', 'b'); else finish(g, '1/2-1/2', 'timeoutvsinsufficient', null);
        } else if (turn === 'b' && g.blackClockMs - elapsed < 0) {
          if (canMate(g.fen, 'w')) finish(g, '1-0', 'timeout', 'w'); else finish(g, '1/2-1/2', 'timeoutvsinsufficient', null);
        }
      }
    }
    return { ok: true, game: gameJson(g, uid) };
  },
  claim_timeout(args, uid) { return rpc.heartbeat(args, uid); },
  request_rematch(args, uid) {
    const g = games.get(args.p_game); if (!g) return { ok: false, error: 'missing' };
    if (!sideOf(g, uid)) return { ok: false, error: 'not_player' };
    if (g.status !== 'finished') return { ok: false, error: 'active', game: gameJson(g, uid) };
    if (g.rematchId) return { ok: true, status: 'paired', game_id: g.rematchId, game: gameJson(g, uid) };
    if (uid === g.whiteId) g.rematchW = true; else g.rematchB = true;
    if (g.rematchW && g.rematchB) {
      const ng = newGame(g.blackId, g.whiteId, g.tcBase, g.tcInc, g.rated);
      g.rematchId = ng.id; g.version++; poke();
      return { ok: true, status: 'paired', game_id: ng.id };
    }
    g.version++; poke();
    return { ok: true, status: 'waiting', game: gameJson(g, uid) };
  },
  leaderboard(args) {
    const kind = ['bullet', 'blitz', 'rapid', 'puzzles'].includes(args.p_kind) ? args.p_kind : 'blitz';
    const pack = (globalThis.__cmLb && globalThis.__cmLb[kind]) || { rows: [], provisional_rows: [], me: null };
    return { ok: true, kind, rows: pack.rows || [], provisional_rows: pack.provisional_rows || [], me: pack.me || null };
  },
  daily_status() {
    return { ok: true, day: '2026-12-01', solved: false, failed: false, attempts: 0, streak: 0, best: 0 };
  },
  daily_mark(args) {
    const outcome = args.p_outcome === 'failed' ? 'failed' : 'solved';
    return { ok: true, day: '2026-12-01', solved: outcome === 'solved', failed: outcome === 'failed', attempts: 1, streak: outcome === 'solved' ? 1 : 0, best: outcome === 'solved' ? 1 : 0 };
  },
  delete_own_account(_a, uid) {
    users.delete(uid); profiles.delete(uid); queue.delete(uid);
    for (const [k, v] of tokens) if (v.uid === uid) tokens.delete(k);
    return null;
  }
};

// Fix heartbeat: capturing oppSeen AFTER overwriting own seen is correct only if we didn't overwrite the opponent.
// We only write our own side, so oppSeen is still the old stamp. Good.

async function handle(req, res) {
  if (req.method === 'OPTIONS') { send(res, 200, {}); return; }
  const url = new URL(req.url, 'http://127.0.0.1');
  const path = url.pathname;
  try {
    if (path === '/__mock' && req.method === 'POST') {
      const b = await readBody(req);
      if (b.reset) { health.delay = 0; health.down = false; }
      if (b.delay != null) health.delay = Math.max(0, Number(b.delay) || 0);
      if (b.down != null) health.down = !!b.down;
      return send(res, 200, { delay: health.delay, down: health.down });
    }
    if (path === '/auth/v1/health') {
      if (health.delay) await new Promise(r => setTimeout(r, health.delay));
      if (health.down) return send(res, 503, { message: 'down' });
      return send(res, 200, { name: 'mock', version: '1' });
    }
    if (path === '/auth/v1/signup' && req.method === 'POST') {
      const b = await readBody(req);
      const meta = b.data || {};
      const name = String(meta.username || '');
      if (!rpc.username_available({ p_name: name })) return send(res, 400, { msg: name.toLowerCase() === 'guest' ? 'errUserReserved' : 'errUserTaken', message: 'errUserTaken' });
      if ([...users.values()].some(u => u.email === b.email)) return send(res, 400, { msg: 'errUserTaken', message: 'errUserTaken' });
      const u = { id: randomUUID(), email: b.email, password: b.password, created: new Date().toISOString(), meta: { username: name, display_name: meta.display_name || name, avatar: meta.avatar || 0, lang: meta.lang || 'fa' } };
      users.set(u.id, u);
      profiles.set(u.id, { id: u.id, username: name, username_lower: name.toLowerCase(), display_name: u.meta.display_name, avatar: +u.meta.avatar || 0, ratings: { bullet: 800, blitz: 800, rapid: 800, puzzles: 1200 }, data: { name: u.meta.display_name, avatar: +u.meta.avatar || 0, settings: { lang: u.meta.lang } }, created_at: u.created });
      return send(res, 200, issue(u));
    }
    if (path === '/auth/v1/token' && req.method === 'POST') {
      const b = await readBody(req);
      if (url.searchParams.get('grant_type') === 'refresh_token') {
        const row = tokens.get(b.refresh_token);
        if (!row || row.kind !== 'refresh') return send(res, 400, { error: 'invalid_grant', msg: 'invalid_grant' });
        const u = users.get(row.uid); if (!u) return send(res, 400, { msg: 'errBadLogin' });
        return send(res, 200, issue(u));
      }
      const u = [...users.values()].find(x => x.email === b.email && x.password === b.password);
      if (!u) return send(res, 400, { error: 'invalid_grant', error_description: 'Invalid login credentials', msg: 'Invalid login credentials' });
      return send(res, 200, issue(u));
    }
    if (path === '/auth/v1/user' && req.method === 'GET') {
      const u = authUser(req); if (!u) return send(res, 401, { message: 'auth' });
      return send(res, 200, userPublic(u));
    }
    if (path === '/auth/v1/user' && req.method === 'PUT') {
      const u = authUser(req); if (!u) return send(res, 401, { message: 'auth' });
      const b = await readBody(req); if (b.password) u.password = b.password;
      return send(res, 200, userPublic(u));
    }
    if (path === '/auth/v1/logout') { return send(res, 204, {}); }
    if (path.startsWith('/rest/v1/rpc/')) {
      const name = path.slice('/rest/v1/rpc/'.length);
      const fn = rpc[name]; if (!fn) return send(res, 404, { message: 'missing rpc' });
      const b = await readBody(req);
      const u = name === 'username_available' ? null : authUser(req);
      if (name !== 'username_available' && name !== 'leaderboard' && !u) return send(res, 401, { message: 'auth' });
      return send(res, 200, fn(b, u && u.id));
    }
    if (path === '/rest/v1/profiles' && req.method === 'GET') {
      const u = authUser(req); if (!u) return send(res, 401, { message: 'auth' });
      const id = (url.searchParams.get('id') || '').replace(/^eq\./, '');
      const p = profiles.get(id);
      if (!p || p.id !== u.id) return send(res, 200, []);
      return send(res, 200, [p]);
    }
    if (path === '/rest/v1/profiles' && req.method === 'PATCH') {
      const u = authUser(req); if (!u) return send(res, 401, { message: 'auth' });
      const id = (url.searchParams.get('id') || '').replace(/^eq\./, '');
      const p = profiles.get(id); if (!p || p.id !== u.id) return send(res, 403, { message: 'forbidden' });
      const b = await readBody(req);
      if (b.display_name != null) p.display_name = String(b.display_name).slice(0, 24);
      if (b.avatar != null) p.avatar = Math.abs(+b.avatar || 0);
      if (b.data) p.data = b.data;
      u.meta.display_name = p.display_name; u.meta.avatar = p.avatar;
      return send(res, 200, [p]);
    }
    if (path === '/rest/v1/saved_games' && req.method === 'GET') {
      const u = authUser(req); if (!u) return send(res, 401, { message: 'auth' });
      const id = (url.searchParams.get('user_id') || '').replace(/^eq\./, '');
      const limit = +(url.searchParams.get('limit') || 30);
      const rows = saved.filter(s => s.user_id === id && s.user_id === u.id).slice(-limit).reverse();
      return send(res, 200, rows);
    }
    if (path === '/rest/v1/saved_games' && req.method === 'POST') {
      const u = authUser(req); if (!u) return send(res, 401, { message: 'auth' });
      const b = await readBody(req);
      if (b.user_id !== u.id) return send(res, 403, { message: 'forbidden' });
      const prev = saved.find(s => s.user_id === b.user_id && s.id === b.id);
      if (prev) prev.record = b.record; else saved.push({ user_id: b.user_id, id: b.id, record: b.record, created_at: new Date().toISOString() });
      return send(res, 201, [b]);
    }
    send(res, 404, { message: 'not found ' + path });
  } catch (e) {
    console.error('[mock]', e && e.stack || e);
    send(res, 500, { message: e.message });
  }
}

function sendFrame(socket, payload) {
  const header = [0x81];
  if (payload.length < 126) header.push(payload.length);
  else header.push(126, payload.length >> 8, payload.length & 0xff);
  socket.write(Buffer.concat([Buffer.from(header), payload]));
}
const server = createServer(handle);
server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return; }
  const accept = createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  sockets.add(socket);
  socket.on('data', () => { });
  socket.on('close', () => sockets.delete(socket));
  socket.on('error', () => sockets.delete(socket));
});
server.listen(PORT, '127.0.0.1', () => console.log('mock cloud on ' + PORT + ' reconnect ' + RECONNECT_MS + 'ms'));
