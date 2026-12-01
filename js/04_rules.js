/* ============================ 5. RULES / GAME STATE (chess.js 0.10.3 wrapper) ============================ */
const Rules = {
  /** Validate a FEN fully: chess.js syntax check + exactly one king each + side not to move not in check. */
  validateFen(fen) {
    if (typeof fen !== 'string') return { ok: false, error: 'not a string' };
    fen = fen.trim().replace(/\s+/g, ' ');
    const parts = fen.split(' ');
    if (parts.length === 4) fen += ' 0 1';
    else if (parts.length === 5) fen += ' 1';
    const v = new Chess().validate_fen(fen);
    if (!v.valid) return { ok: false, error: v.error };
    const place = fen.split(' ')[0];
    const wk = (place.match(/K/g) || []).length, bk = (place.match(/k/g) || []).length;
    if (wk !== 1 || bk !== 1) return { ok: false, error: 'each side needs exactly one king' };
    if (/[pP]/.test(place.split('/')[0]) || /[pP]/.test(place.split('/')[7])) return { ok: false, error: 'pawn on first/last rank' };
    const c = new Chess(fen);
    // side NOT to move must not be in check
    const flipped = fen.split(' '); flipped[1] = flipped[1] === 'w' ? 'b' : 'w'; flipped[3] = '-';
    const c2 = new Chess(); if (c2.load(flipped.join(' ')) && c2.in_check()) return { ok: false, error: 'side not to move is in check' };
    return { ok: true, fen: c.fen() };
  },
  /** Can `color` still deliver mate with its remaining material? (used for flag-fall rule) */
  canMate(fen, color) {
    const place = fen.split(' ')[0];
    let n = 0, b = 0, other = 0;
    for (const ch of place) {
      if (!/[a-zA-Z]/.test(ch)) continue;
      const isW = ch === ch.toUpperCase(); if ((color === 'w') !== isW) continue;
      const p = ch.toLowerCase();
      if (p === 'k') continue; if (p === 'n') n++; else if (p === 'b') b++; else other++;
    }
    if (other > 0) return true;           // any pawn / rook / queen
    if (n + b >= 2) return true;          // two minors can (in principle) mate
    return false;                         // bare king or a single minor piece
  },
  materialDiff(fen) {
    let w = 0, bl = 0;
    for (const ch of fen.split(' ')[0]) { const p = ch.toLowerCase(); if (PIECE_VALUE[p] === undefined) continue; if (ch === p) bl += PIECE_VALUE[p]; else w += PIECE_VALUE[p]; }
    return w - bl;
  },
  uci(m) { return m.from + m.to + (m.promotion || ''); },
  parseUci(u) { return u && u.length >= 4 ? { from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined } : null; }
};

/** GameState: a start position + list of plies, with a live chess.js instance at the tip. */
class GameState {
  constructor(fen) { this.reset(fen); }
  reset(fen = CFG.START_FEN) {
    const v = Rules.validateFen(fen);
    if (!v.ok) throw new Error('Invalid FEN: ' + v.error);
    this.chess = new Chess(v.fen);
    this.startFen = this.chess.fen();
    this.plies = [];
    this.headers = {};
    return this;
  }
  get length() { return this.plies.length; }
  get fen() { return this.chess.fen(); }
  get turn() { return this.chess.turn(); }
  fenAt(ply) { return ply <= 0 ? this.startFen : this.plies[Math.min(ply, this.plies.length) - 1].fenAfter; }
  turnAt(ply) { return this.fenAt(ply).split(' ')[1]; }
  legalFrom(sq) { return this.chess.moves({ square: sq, verbose: true }); }
  allLegal() { return this.chess.moves({ verbose: true }); }
  isPromotion(from, to) { return this.legalFrom(from).some(m => m.to === to && m.promotion); }
  /** Play a move {from,to,promotion} or SAN/UCI string; returns ply record or null if illegal. */
  move(input, extra) {
    let mvIn = input;
    if (typeof input === 'string') mvIn = /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(input) ? Rules.parseUci(input) : input;
    if (mvIn && typeof mvIn === 'object' && !mvIn.promotion) {
      // default-free promotion: caller must specify; but tolerate missing piece by refusing
      if (this.isPromotion(mvIn.from, mvIn.to)) return null;
    }
    const fenBefore = this.chess.fen();
    const m = this.chess.move(mvIn, typeof mvIn === 'string' ? { sloppy: true } : undefined);
    if (!m) return null;
    const ply = {
      san: m.san, from: m.from, to: m.to, promotion: m.promotion, color: m.color, piece: m.piece, captured: m.captured, flags: m.flags,
      uci: Rules.uci(m), fenBefore, fenAfter: this.chess.fen(), check: this.chess.in_check(), ...(extra || {})
    };
    this.plies.push(ply);
    return ply;
  }
  undo() { if (!this.plies.length) return null; this.chess.undo(); return this.plies.pop(); }
  /** Truncate history to `ply` plies (used when moving from a reviewed position in analysis). */
  truncate(ply) { while (this.plies.length > ply) this.undo(); }
  status() {
    const c = this.chess;
    if (c.in_checkmate()) { const w = c.turn() === 'w' ? 'b' : 'w'; return { over: true, winner: w, result: w === 'w' ? '1-0' : '0-1', reason: 'checkmate' }; }
    if (c.in_stalemate()) return { over: true, winner: null, result: '1/2-1/2', reason: 'stalemate' };
    if (c.insufficient_material()) return { over: true, winner: null, result: '1/2-1/2', reason: 'insufficient' };
    if (c.in_threefold_repetition()) return { over: true, winner: null, result: '1/2-1/2', reason: 'threefold' };
    if (c.in_draw()) return { over: true, winner: null, result: '1/2-1/2', reason: 'fifty' };
    return { over: false };
  }
  pgn(headers = {}, result = '*') {
    const c = new Chess(this.startFen);
    const H = Object.assign({ Event: 'ChessMaster Pro game', Site: 'ChessMaster Pro', Date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'), Round: '-', White: 'White', Black: 'Black', Result: result }, this.headers, headers);
    if (this.startFen !== CFG.START_FEN) { H.SetUp = '1'; H.FEN = this.startFen; }
    const args = []; for (const k in H) args.push(k, String(H[k]));
    c.header(...args);
    for (const p of this.plies) c.move({ from: p.from, to: p.to, promotion: p.promotion });
    let s = c.pgn({ max_width: 80, newline_char: '\n' });
    if (!/(1-0|0-1|1\/2-1\/2|\*)\s*$/.test(s)) s += ' ' + H.Result;
    return s;
  }
  /** Replace this game with a parsed PGN. Returns true on success. */
  loadPgn(text) {
    const probe = new Chess();
    const clean = String(text).replace(/\r/g, '').replace(/\{[^}]*\}/g, ' ').replace(/\$\d+/g, ' ').trim();
    if (!clean) return false;
    let ok = probe.load_pgn(clean, { sloppy: true });
    if (!ok) { // tolerate move lists without headers / odd spacing
      ok = probe.load_pgn(clean.replace(/\s+/g, ' '), { sloppy: true });
      if (!ok) return false;
    }
    const hdr = probe.header();
    const hist = probe.history({ verbose: true });
    if (!hist.length && !hdr.FEN) return false;
    const start = hdr.FEN || CFG.START_FEN;
    this.reset(start);
    for (const m of hist) if (!this.move({ from: m.from, to: m.to, promotion: m.promotion })) return false;
    this.headers = {}; for (const k of ['Event', 'Site', 'Date', 'White', 'Black', 'WhiteElo', 'BlackElo', 'TimeControl']) if (hdr[k]) this.headers[k] = hdr[k];
    this.importedResult = hdr.Result;
    return true;
  }
  clone() { const g = new GameState(this.startFen); for (const p of this.plies) g.move({ from: p.from, to: p.to, promotion: p.promotion }); g.headers = { ...this.headers }; return g; }
}

/* Opponent-geometry helper for premoves: squares a piece could reach on an empty board (+ captures). */
function premoveDests(fen, sq, color) {
  const board = new Chess(fen);
  const p = board.get(sq); if (!p || p.color !== color) return [];
  const f = FILES.indexOf(sq[0]), r = +sq[1], out = new Set();
  const add = (ff, rr) => { if (ff >= 0 && ff < 8 && rr >= 1 && rr <= 8) out.add(FILES[ff] + rr); };
  const ray = dirs => dirs.forEach(([df, dr]) => { for (let i = 1; i < 8; i++) add(f + df * i, r + dr * i); });
  switch (p.type) {
    case 'p': { const d = color === 'w' ? 1 : -1; add(f, r + d); if ((color === 'w' && r === 2) || (color === 'b' && r === 7)) add(f, r + 2 * d); add(f - 1, r + d); add(f + 1, r + d); break; }
    case 'n': [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(([a, b]) => add(f + a, r + b)); break;
    case 'b': ray([[1, 1], [1, -1], [-1, 1], [-1, -1]]); break;
    case 'r': ray([[1, 0], [-1, 0], [0, 1], [0, -1]]); break;
    case 'q': ray([[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]); break;
    case 'k': for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) add(f + a, r + b);
      { const home = color === 'w' ? 'e1' : 'e8'; const cast = fen.split(' ')[2]; if (sq === home) { if (cast.includes(color === 'w' ? 'K' : 'k')) add(6, r); if (cast.includes(color === 'w' ? 'Q' : 'q')) add(2, r); } }
      break;
  }
  // can't premove onto own king (never capturable)
  return [...out].filter(s => { const q = board.get(s); return !(q && q.color === color && q.type === 'k'); });
}
