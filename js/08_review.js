/* ============================ 10. GAME REVIEW (win% model, move classification, accuracy) ============================ */
const Review = {
  /** Win probability (0..100) for White from a White-POV score (lichess-style logistic model). */
  winPct(s) {
    if (!s) return 50;
    if (s.type === 'mate') return s.value > 0 ? 100 : s.value < 0 ? 0 : 50;
    const cp = Math.max(-1000, Math.min(1000, s.value));
    return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
  },
  moveAccuracy(winLoss) { return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * winLoss) - 3.1669)); },
  aggregate(accs) {
    if (!accs.length) return null;
    const mean = accs.reduce((a, b) => a + b, 0) / accs.length;
    const harm = accs.length / accs.reduce((a, b) => a + 1 / Math.max(1, b), 0);
    return Math.round(((mean + harm) / 2) * 10) / 10;
  },
  /** Did the mover leave material en prise in a way that loses >= 2 points if the opponent captures? */
  isSacrifice(ply) {
    if (ply.piece === 'k' || ply.promotion) return false;
    const c = new Chess(ply.fenAfter);
    const myVal = PIECE_VALUE[ply.piece], gained = ply.captured ? PIECE_VALUE[ply.captured] : 0;
    const takers = c.moves({ verbose: true }).filter(m => m.to === ply.to && m.captured);
    if (!takers.length) {
      // also count leaving another piece hanging (e.g. a discovered sac): any capture winning >= 3 net
      const caps = c.moves({ verbose: true }).filter(m => m.captured && PIECE_VALUE[m.captured] >= 3);
      for (const m of caps) { c.move(m); const re = c.moves({ verbose: true }).some(x => x.to === m.to && x.captured); c.undo(); if (!re && PIECE_VALUE[m.captured] >= 3 && m.piece !== 'k') return true; }
      return false;
    }
    if (myVal - gained < 2) return false;
    const low = takers.reduce((a, m) => Math.min(a, PIECE_VALUE[m.piece] || 0.5), 99);
    if (low + 1 < myVal) return true; // can be taken by a cheaper piece
    // equal attacker: is it defended?
    const t = takers[0]; c.move(t);
    const recapture = c.moves({ verbose: true }).some(x => x.to === ply.to && x.captured);
    return !recapture;
  },
  /** Win% loss bands (mover's win% before minus after). The top engine move, or a loss under 2, is Best.
      Excellent < 5, Good < 10, Inaccuracy < 20, Mistake < 30, otherwise Blunder.
      Brilliant: the engine's only top move, a real sacrifice, and the mover stays at least 45 win% (and was under 97).
      Great: the top move is at least 18 win% better than the second line (staying above 40), or it turns a position under 35 into one of at least 50.
      Missing a forced mate (mate score before, not the mating move, and not still mating) is always a Blunder. */
  classify(ply, before, after, idx, game) {
    const mover = ply.color;
    const wb = mover === 'w' ? this.winPct(before.score) : 100 - this.winPct(before.score);
    const wa = mover === 'w' ? this.winPct(after.score) : 100 - this.winPct(after.score);
    const loss = Math.max(0, wb - wa);
    const acc = this.moveAccuracy(loss);
    const legalCount = new Chess(ply.fenBefore).moves().length;
    if (legalCount === 1) return { cls: 'forced', loss, acc: 100 };
    if (idx < 20 && typeof Openings !== 'undefined' && Openings.lookupFen(ply.fenAfter) && loss < 10) return { cls: 'book', loss, acc: Math.max(acc, 90) };
    const mateFor = (s) => s && s.type === 'mate' && ((mover === 'w' && s.value > 0) || (mover === 'b' && s.value < 0));
    if (mateFor(before.score) && before.best && before.best !== ply.uci && !mateFor(after.score)) {
      const hard = Math.max(loss, 30);
      return { cls: 'blunder', loss: hard, acc: this.moveAccuracy(hard) };
    }
    if (after.terminal === 'mate') return { cls: 'best', loss: 0, acc: 100 };
    const isBest = before.best === ply.uci || loss < 2;
    let cls;
    if (isBest) {
      cls = 'best';
      const secondWin = before.second ? (mover === 'w' ? this.winPct(before.second) : 100 - this.winPct(before.second)) : null;
      if (wa >= 45 && wb < 97 && this.isSacrifice(ply) && before.best === ply.uci) cls = 'brilliant';
      else if (secondWin !== null && before.best === ply.uci && wb - secondWin >= 18 && wa >= 40) cls = 'great';
      else if (wb < 35 && wa >= 50 && before.best === ply.uci) cls = 'great';
    }
    else if (loss < 5) cls = 'excellent';
    else if (loss < 10) cls = 'good';
    else if (loss < 20) cls = 'inaccuracy';
    else if (loss < 30) cls = 'mistake';
    else cls = 'blunder';
    if (cls === 'blunder' && wa > 85) cls = 'inaccuracy';
    return { cls, loss, acc };
  },
  speedOf(name) { return name === 'deep' ? { depth: 14, movetime: 700, id: 'deep' } : { depth: 8, movetime: 220, id: 'fast' }; },
  cacheKey(game, speed) { return (speed || 'fast') + '|' + game.startFen + '|' + game.plies.map(p => p.uci).join(' '); },
  cacheGet(key) {
    try {
      const all = JSON.parse(SafeStorage.getItem('chessmaster_review_v1') || '{}');
      return all[key] || null;
    } catch (_) { return null; }
  },
  cacheSet(key, review) {
    try {
      const all = JSON.parse(SafeStorage.getItem('chessmaster_review_v1') || '{}');
      const slim = { evals: review.evals.map(e => ({ score: e.score, best: e.best, second: e.second, terminal: e.terminal, pv: (e.pv || []).slice(0, 6) })), moves: review.moves, accuracy: review.accuracy, counts: review.counts, fenKey: review.fenKey, speed: review.speed };
      all[key] = slim;
      const keys = Object.keys(all);
      while (keys.length > 12) delete all[keys.shift()];
      SafeStorage.setItem('chessmaster_review_v1', JSON.stringify(all));
    } catch (_) { }
  },
  /** Run engine over every position; reports progress; returns review object or null if cancelled. */
  async run(game, { onProgress, token, speed } = {}) {
    const pace = this.speedOf(speed);
    const n = game.length; const evals = new Array(n + 1);
    await Engines.analyst.init();
    Engines.analyst.cancelAll();
    for (let i = 0; i <= n; i++) {
      if (token && token.cancelled) return null;
      const fen = game.fenAt(i); const c = new Chess(fen); const turn = c.turn();
      if (c.in_checkmate()) evals[i] = { score: { type: 'mate', value: turn === 'w' ? -1 : 1 }, best: null, second: null, terminal: 'mate' };
      else if (c.in_stalemate() || c.insufficient_material()) evals[i] = { score: { type: 'cp', value: 0 }, best: null, second: null, terminal: 'draw' };
      else {
        const r = await Engines.analyst.search({ fen, depth: pace.depth, movetime: pace.movetime, multipv: 2 });
        if (token && token.cancelled) return null;
        if (r.cancelled && !(r.lines && r.lines.length)) return null;
        const l1 = r.lines[0], l2 = r.lines[1];
        evals[i] = { score: l1 ? whitePOV(l1.score, turn) : { type: 'cp', value: 0 }, best: r.bestmove || (l1 && l1.pv[0]) || null, second: l2 ? whitePOV(l2.score, turn) : null, pv: l1 ? l1.pv : [] };
      }
      onProgress && onProgress((i + 1) / (n + 1), i, evals[i]);
    }
    const moves = [], acc = { w: [], b: [] }, counts = { w: {}, b: {} };
    for (let i = 1; i <= n; i++) {
      const ply = game.plies[i - 1];
      const res = this.classify(ply, evals[i - 1], evals[i], i - 1, game);
      moves.push({ ...res, best: evals[i - 1].best, bestSan: this.uciToSan(ply.fenBefore, evals[i - 1].best) });
      acc[ply.color].push(res.acc); counts[ply.color][res.cls] = (counts[ply.color][res.cls] || 0) + 1;
    }
    return { evals, moves, accuracy: { w: this.aggregate(acc.w), b: this.aggregate(acc.b) }, counts, speed: pace.id, fenKey: game.startFen + '|' + game.plies.map(p => p.uci).join(' ') };
  },
  uciToSan(fen, uci) { if (!uci) return null; try { const c = new Chess(fen); const m = c.move(Rules.parseUci(uci)); return m ? m.san : null; } catch (_) { return null; } }
};

/* ============================ 11. PUZZLES ============================
   The page ships 50 built-in puzzles. About 20,000 more live in data/puzzles/rNNNN.json
   and are fetched the first time the puzzles tab needs that rating band.
   Lichess semantics: moves[0] is the opponent's move and is played before the user moves. */
const PUZZLE_THEMES = ['mate1', 'mate2', 'mate3', 'fork', 'pin', 'skewer', 'discovered', 'hanging', 'endgame', 'sacrifice'];
function puzzlePopcount(bits) {
  if (!bits) return 0;
  let n = 0;
  try {
    const bin = atob(bits);
    for (let i = 0; i < bin.length; i++) { let x = bin.charCodeAt(i); while (x) { n += x & 1; x >>= 1; } }
  } catch (_) { return 0; }
  return n;
}
function puzzleBitOn(bits, index) {
  if (!bits || index < 0) return false;
  try {
    const bin = atob(bits);
    const byte = bin.charCodeAt(index >> 3);
    if (!byte) return false;
    return !!(byte & (1 << (index & 7)));
  } catch (_) { return false; }
}
function puzzleSetBit(index) {
  const total = (Puzzles.index && Puzzles.index.total) || (index + 1);
  const len = Math.ceil(Math.max(total, index + 1) / 8);
  const bytes = new Uint8Array(len);
  try {
    const bin = atob(Store.data.puzzle.bits || '');
    for (let i = 0; i < bin.length && i < len; i++) bytes[i] = bin.charCodeAt(i);
  } catch (_) { }
  bytes[index >> 3] |= 1 << (index & 7);
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  Store.data.puzzle.bits = btoa(s);
}
const Puzzles = {
  themes: PUZZLE_THEMES,
  index: null,
  bands: new Map(),
  failed: false,
  _indexP: null,
  assetV() {
    try {
      const s = document.querySelector('script[src*="bundle.js"]');
      const m = s && /[?&]v=([^&]+)/.exec(s.getAttribute('src') || '');
      return m ? m[1] : '';
    } catch (_) { return ''; }
  },
  url(file) {
    const v = this.assetV();
    return 'data/puzzles/' + file + (v ? ('?v=' + encodeURIComponent(v)) : '');
  },
  primary(mask) {
    for (let i = 0; i < PUZZLE_THEMES.length; i++) if (mask & (1 << i)) return PUZZLE_THEMES[i];
    return 'fork';
  },
  decode(row) {
    const mask = row[4] | 0;
    return { id: row[0], fen: row[1], moves: String(row[2]).split(' '), rating: row[3] | 0, mask, n: row[5] | 0, theme: this.primary(mask) };
  },
  async ensureIndex() {
    if (this.index || this.failed) return this.index;
    if (this._indexP) return this._indexP;
    this._indexP = (async () => {
      try {
        const res = await fetch(this.url('index.json'));
        if (!res.ok) throw new Error('HTTP ' + res.status);
        this.index = await res.json();
        return this.index;
      } catch (e) {
        console.info('[puzzles] using the built-in set (' + ((e && e.message) || 'unavailable') + ')');
        this.failed = true; this.index = null; return null;
      } finally { this._indexP = null; }
    })();
    return this._indexP;
  },
  async ensureBand(id) {
    if (this.bands.has(id)) return this.bands.get(id);
    const res = await fetch(this.url(id + '.json'));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const raw = await res.json();
    const solved = new Set(Store.data.puzzle.solved || []);
    const list = raw.puzzles.map(row => this.decode(row));
    for (const p of list) if (solved.has(p.id) && !puzzleBitOn(Store.data.puzzle.bits, p.n)) puzzleSetBit(p.n);
    this.bands.set(id, list);
    return list;
  },
  isSolved(p) {
    if (!p) return false;
    if (Number.isInteger(p.n) && puzzleBitOn(Store.data.puzzle.bits, p.n)) return true;
    return (Store.data.puzzle.solved || []).includes(p.id);
  },
  markSolved(p) {
    if (!p) return;
    if (Number.isInteger(p.n)) puzzleSetBit(p.n);
    else if (!(Store.data.puzzle.solved || []).includes(p.id)) Store.data.puzzle.solved.push(p.id);
  },
  progress() {
    if (this.index && this.index.total) return { solved: puzzlePopcount(Store.data.puzzle.bits), total: this.index.total };
    return { solved: (Store.data.puzzle.solved || []).length, total: PUZZLES.length };
  },
  label() { const p = this.progress(); return p.solved + '/' + p.total; },
  pickBuiltin(theme, rating, excludeId) {
    const solved = new Set(Store.data.puzzle.solved || []);
    let pool = PUZZLES.filter(p => (theme === 'all' || p.theme === theme) && p.id !== excludeId);
    let fresh = pool.filter(p => !solved.has(p.id));
    if (!fresh.length) { fresh = pool; if (pool.length) { try { toast(t('pzDoneAll')); } catch (_) { } } }
    if (!fresh.length) return PUZZLES[0];
    fresh.sort((a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating));
    const top = fresh.slice(0, Math.min(4, fresh.length));
    return top[Math.floor(Math.random() * top.length)];
  },
  async collect(theme, rating, width, excludeId) {
    const bit = theme === 'all' ? 0 : (1 << PUZZLE_THEMES.indexOf(theme));
    if (theme !== 'all' && bit <= 0) return [];
    const bands = this.index.bands.filter(b => b.max >= rating - width && b.min <= rating + width);
    const out = [];
    for (const b of bands) {
      let list;
      try { list = await this.ensureBand(b.id); }
      catch (e) { this.failed = true; throw e; }
      for (const p of list) {
        if (p.id === excludeId) continue;
        if (Math.abs(p.rating - rating) > width) continue;
        if (bit && !(p.mask & bit)) continue;
        out.push(p);
      }
    }
    return out;
  },
  async pick(theme, rating, excludeId) {
    const idx = await this.ensureIndex();
    if (!idx) return this.pickBuiltin(theme, rating, excludeId);
    let fresh = [];
    for (let width = 150; width <= 900; width += 150) {
      let pool;
      try { pool = await this.collect(theme, rating, width, excludeId); }
      catch (_) { return this.pickBuiltin(theme, rating, excludeId); }
      fresh = pool.filter(p => !this.isSolved(p));
      if (fresh.length) break;
    }
    let pool = fresh;
    if (!pool.length) {
      try {
        const all = await this.collect(theme, rating, 2400, excludeId);
        if (all.length) { pool = all; try { toast(t('pzDoneAll')); } catch (_) { } }
      } catch (_) { return this.pickBuiltin(theme, rating, excludeId); }
    }
    if (!pool.length) return this.pickBuiltin(theme, rating, excludeId);
    pool.sort((a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating) || (a.id < b.id ? -1 : 1));
    const top = pool.slice(0, Math.min(8, pool.length));
    return top[Math.floor(Math.random() * top.length)];
  },
  /** The 50 built-in puzzles. The full set is checked by scripts/verify-puzzles.mjs. */
  verifyAll() {
    const bad = [];
    for (const p of PUZZLES) {
      const c = new Chess(p.fen); let ok = true;
      for (const u of p.moves) { if (!c.move(Rules.parseUci(u))) { ok = false; break; } }
      if (ok && (p.theme === 'mate1' || p.theme === 'mate2') && !c.in_checkmate()) ok = false;
      if (!ok) bad.push(p.id);
    }
    return bad;
  }
};
