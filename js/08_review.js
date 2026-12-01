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
  classify(ply, before, after, idx, game) {
    // before/after: {score (White POV), best (uci), second (White POV score|null)}
    const mover = ply.color, sign = mover === 'w' ? 1 : -1;
    const wb = mover === 'w' ? this.winPct(before.score) : 100 - this.winPct(before.score);
    const wa = mover === 'w' ? this.winPct(after.score) : 100 - this.winPct(after.score);
    const loss = Math.max(0, wb - wa);
    const acc = this.moveAccuracy(loss);
    const legalCount = new Chess(ply.fenBefore).moves().length;
    if (legalCount === 1) return { cls: 'forced', loss, acc: 100 };
    if (idx < 20 && Openings.lookupFen(ply.fenAfter) && loss < 10) return { cls: 'book', loss, acc: Math.max(acc, 90) };
    if (after.terminal === 'mate') return { cls: 'best', loss: 0, acc: 100 };
    const isBest = before.best === ply.uci || loss < 0.6;
    let cls;
    if (isBest) {
      cls = 'best';
      const secondWin = before.second ? (mover === 'w' ? this.winPct(before.second) : 100 - this.winPct(before.second)) : null;
      if (wa >= 45 && wb < 97 && this.isSacrifice(ply) && before.best === ply.uci) cls = 'brilliant';
      else if (secondWin !== null && before.best === ply.uci && wb - secondWin >= 18 && wa >= 40) cls = 'great';
      else if (wb < 35 && wa >= 50 && before.best === ply.uci) cls = 'great';
    }
    else if (loss < 5) cls = 'good';
    else if (loss < 10) cls = 'inaccuracy';
    else if (loss < 20) cls = 'mistake';
    else cls = 'blunder';
    // mate-related corrections: missing a forced mate while still winning big is at most a mistake
    if ((cls === 'blunder') && wa > 85) cls = 'inaccuracy';
    void sign;
    return { cls, loss, acc };
  },
  /** Run engine over every position; reports progress; returns review object or null if cancelled. */
  async run(game, { onProgress, token } = {}) {
    const n = game.length; const evals = new Array(n + 1);
    await Engines.analyst.init();
    Engines.analyst.cancelAll();
    for (let i = 0; i <= n; i++) {
      if (token && token.cancelled) return null;
      const fen = game.fenAt(i); const c = new Chess(fen); const turn = c.turn();
      if (c.in_checkmate()) evals[i] = { score: { type: 'mate', value: turn === 'w' ? -1 : 1 }, best: null, second: null, terminal: 'mate' };
      else if (c.in_stalemate() || c.insufficient_material()) evals[i] = { score: { type: 'cp', value: 0 }, best: null, second: null, terminal: 'draw' };
      else {
        const r = await Engines.analyst.search({ fen, depth: CFG.REVIEW_DEPTH, movetime: CFG.REVIEW_MOVETIME, multipv: 2 });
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
    return { evals, moves, accuracy: { w: this.aggregate(acc.w), b: this.aggregate(acc.b) }, counts, fenKey: game.startFen + '|' + game.plies.map(p => p.uci).join(' ') };
  },
  uciToSan(fen, uci) { if (!uci) return null; try { const c = new Chess(fen); const m = c.move(Rules.parseUci(uci)); return m ? m.san : null; } catch (_) { return null; } }
};

/* ============================ 11. PUZZLES ============================ */
const Puzzles = {
  list() { return PUZZLES; },
  byId(id) { return PUZZLES.find(p => p.id === id); },
  pick(theme, rating, excludeId) {
    const solved = new Set(Store.data.puzzle.solved);
    let pool = PUZZLES.filter(p => (theme === 'all' || p.theme === theme) && p.id !== excludeId);
    let fresh = pool.filter(p => !solved.has(p.id));
    if (!fresh.length) { fresh = pool; if (pool.length) toast(t('pzDoneAll')); }
    if (!fresh.length) return PUZZLES[0];
    fresh.sort((a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating));
    const top = fresh.slice(0, Math.min(4, fresh.length));
    return top[Math.floor(Math.random() * top.length)];
  },
  /** Validate every puzzle with chess.js: all moves legal, mate themes end in checkmate. */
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
