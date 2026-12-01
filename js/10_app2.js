  /* ---------- GAME REVIEW UI ---------- */
  cancelReview() { if (this.reviewToken) this.reviewToken.cancelled = true; this.reviewToken = null; if (this.reviewing) { this.reviewing = false; Engines.analyst.cancelAll(); } },
  async startReview() {
    const c = this.ctx();
    if (this.view === 'play' && !this.P.over) { toast(t('reviewOnlyOver')); return; }
    if (!c.game.length) { toast(t('reviewNeedMoves')); return; }
    if (this.reviewing) { toast(t('reviewBusy')); return; }
    const speed = (Store.data.settings && Store.data.settings.reviewSpeed) === 'deep' ? 'deep' : 'fast';
    const key = Review.cacheKey(c.game, speed);
    const cached = Review.cacheGet(key);
    if (cached) { c.review = cached; c.reviewProgress = 1; toast(t('reviewDone')); if (this.ctx() === c) this.refresh(false); return cached; }
    if (c.review && c.review.fenKey === key.split('|').slice(1).join('|') && c.review.speed === speed) { this.refresh(false); return c.review; }
    const token = { cancelled: false }; this.reviewToken = token; this.reviewing = true; c.review = null; c.reviewProgress = 0;
    ++this.evalGen;
    this.renderGamePanel();
    const game = c.game.clone();
    const res = await Review.run(game, { token, speed, onProgress: (f, i, ev) => { if (token.cancelled) return; c.reviewProgress = f; const bar = document.getElementById('rv-progress'); if (bar) bar.style.width = Math.round(f * 100) + '%'; if (this.ctx() === c && c.viewPly === i) this.setEvalBar(ev.score); } });
    if (token.cancelled || this.reviewToken !== token) return null;
    this.reviewing = false; this.reviewToken = null;
    if (!res) { this.renderGamePanel(); return null; }
    const nowKey = Review.cacheKey(c.game, speed);
    if (nowKey !== speed + '|' + res.fenKey) { this.renderGamePanel(); return null; }
    c.review = res; Review.cacheSet(nowKey, res); toast(t('reviewDone'));
    if (this.ctx() === c) { c.viewPly = Math.min(c.viewPly, c.game.length); this.refresh(false); }
    return res;
  },
  retryReviewedMove() {
    const c = this.ctx();
    if (!c || !c.game || c.viewPly < 1) return;
    const back = c.viewPly - 1;
    if (this.view === 'analysis') { this.goToPly(back); return; }
    const g = c.game.clone(); g.truncate(back);
    this.loadIntoAnalysis(g, t('retryMove'));
    this.refresh(false);
  },
  reviewArrow() {
    if (this._showBest === false) return [];
    const c = this.ctx(); if (!c.review || this.view === 'puzzles') return [];
    const ev = c.review.evals[c.viewPly];
    const uci = ev && ev.best;
    if (!uci || uci.length < 4) return [];
    return [{ from: uci.slice(0, 2), to: uci.slice(2, 4), color: '#5fae3c' }];
  },
  applyReviewOverlay() {
    const c = this.ctx();
    if (!c.review || c.viewPly < 1 || !c.review.moves[c.viewPly - 1]) { this.board.setBadge(null); if (this.view === 'play' && this.P.hintArrow) this.board.setSysArrows([this.P.hintArrow]); return; }
    const ply = c.game.plies[c.viewPly - 1], m = c.review.moves[c.viewPly - 1];
    this.board.setBadge({ sq: ply.to, cls: m.cls });
    this.board.setSysArrows(this.reviewArrow());
  },
  renderReviewBox() {
    const c = this.ctx(), wrap = $('review-wrap');
    if (this.view === 'puzzles') { wrap.classList.add('hidden'); return; }
    if (this.reviewing && this.reviewToken && this.ctx() === c && c.reviewProgress !== undefined && !c.review) {
      wrap.classList.remove('hidden');
      wrap.innerHTML = `<div class="review-box"><div style="font-weight:800;display:flex;gap:8px;align-items:center;justify-content:space-between"><span style="display:flex;gap:8px;align-items:center"><span class="spinner" style="width:18px;height:18px;border-width:3px"></span>${esc(t('reviewing'))}</span><button type="button" class="btn btn-sec btn-sm" id="rv-cancel">${esc(t('cancelReview'))}</button></div><div class="progress"><div id="rv-progress" style="width:${Math.round((c.reviewProgress || 0) * 100)}%"></div></div></div>`;
      const cancel = document.getElementById('rv-cancel'); if (cancel) cancel.addEventListener('click', () => this.cancelReview());
      return;
    }
    if (!c.review) { wrap.classList.add('hidden'); wrap.innerHTML = ''; return; }
    const R = c.review; wrap.classList.remove('hidden');
    const order = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'blunder'];
    const rows = order.map(k => `<tr><td class="mono">${R.counts.w[k] || 0}</td><td><span class="cn">${badgeSVG(k)}${esc(t('c_' + k))}</span></td><td class="mono">${R.counts.b[k] || 0}</td></tr>`).join('');
    // eval graph
    const n = R.evals.length; const W = 300, H = 70;
    const pts = R.evals.map((e, i) => `${(i / Math.max(1, n - 1) * W).toFixed(1)},${(H - Review.winPct(e.score) / 100 * H).toFixed(1)}`);
    const area = `M0,${H} L${pts.join(' L')} L${W},${H} Z`;
    const mx = (c.viewPly / Math.max(1, n - 1)) * W;
    const dots = R.moves.map((m, i) => ['mistake', 'blunder', 'brilliant', 'great'].includes(m.cls) ? `<circle cx="${((i + 1) / Math.max(1, n - 1) * W).toFixed(1)}" cy="${(H - Review.winPct(R.evals[i + 1].score) / 100 * H).toFixed(1)}" r="2.6" fill="${CLASS_META[m.cls].color}"/>` : '').join('');
    let note = '';
    if (c.viewPly > 0 && R.moves[c.viewPly - 1]) {
      const m = R.moves[c.viewPly - 1], p = c.game.plies[c.viewPly - 1];
      const bad = ['inaccuracy', 'mistake', 'blunder'].includes(m.cls);
      const pv = ((R.evals[c.viewPly - 1] && R.evals[c.viewPly - 1].pv) || []).slice(0, 6).join(' ');
      note = `<div class="review-note">${badgeSVG(m.cls)}<span><b>${esc(p.san)}</b> ${esc(t('c_' + m.cls))}${bad && m.bestSan ? ` — ${esc(t('bestWas'))} <b style="color:var(--green)">${esc(m.bestSan)}</b>` : ''}${pv ? `<div class="engine-line">${esc(t('engineLine'))}: <span class="mono ltr">${esc(pv)}</span></div>` : ''}</span></div><button type="button" class="btn btn-sec btn-sm" id="rv-retry">${esc(t('retryMove'))}</button>`;
    }
    const showBest = this._showBest !== false;
    wrap.innerHTML = `<div class="review-box">
      <div class="acc-row"><div class="acc w"><div class="v mono">${R.accuracy.w ?? '—'}</div><div class="n">${esc(t('accuracy'))} · ${esc(t('whiteAcc'))}</div></div><div class="acc b"><div class="v mono">${R.accuracy.b ?? '—'}</div><div class="n">${esc(t('accuracy'))} · ${esc(t('blackAcc'))}</div></div></div>
      <svg class="graph" id="rv-graph" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${area}" fill="#fff"/><line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" stroke="#888" stroke-width=".6" stroke-dasharray="3 3"/>${dots}<line x1="${mx}" y1="0" x2="${mx}" y2="${H}" stroke="#81b64c" stroke-width="1.6"/></svg>
      <label class="toggle" style="padding:0;font-size:.82rem"><span>${esc(t('showBest'))}</span><input type="checkbox" id="chk-review-arrow"${showBest ? ' checked' : ''}></label>
      ${note}
      <details open><summary style="cursor:pointer;font-size:.82rem;color:var(--muted);font-weight:700">${esc(t('gameReview'))}</summary><table class="cls-table">${rows}</table></details></div>`;
    $('rv-graph').addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); this.goToPly(Math.round((e.clientX - r.left) / r.width * (n - 1))); });
    const retry = document.getElementById('rv-retry'); if (retry) retry.addEventListener('click', () => this.retryReviewedMove());
    const arrow = document.getElementById('chk-review-arrow'); if (arrow) arrow.addEventListener('change', () => { this._showBest = arrow.checked; this.applyReviewOverlay(); });
  },

  /* ---------- ANALYSIS ---------- */
  analysisMove(mv) {
    const A = this.A;
    if (A.viewPly < A.game.length) A.game.truncate(A.viewPly);
    const ply = A.game.move(mv); if (!ply) { Sound.play('illegal'); this.refresh(false); return false; }
    A.viewPly = A.game.length; A.review = null;
    const st = A.game.status();
    this.refresh(true); Sound.forMove(ply, ply.check, st.over);
    return true;
  },
  loadIntoAnalysis(game, title) {
    this.cancelReview();
    this.A = { game, viewPly: game.length, orientation: 'w', review: null, title };
    this.lastEval = null; this.show('analysis');
  },

  /* ---------- PUZZLES ---------- */
  async nextPuzzle() {
    const theme = $('pz-filter').value; const cur = this.Z.puzzle ? this.Z.puzzle.id : null;
    if (!this.Z.puzzle && $('pz-title')) $('pz-title').textContent = t('pzLoading');
    const p = await Puzzles.pick(theme, Store.data.ratings.puzzles.elo, cur);
    if (p) this.loadPuzzle(p);
  },
  loadPuzzle(p, retry = false) {
    if (!p) return;
    const Z = this.Z; Z.gen++; const gen = Z.gen;
    Object.assign(Z, { puzzle: p, game: new GameState(p.fen), viewPly: 0, step: 0, state: 'opp', failed: false, hintUsed: false, hintLevel: 0, rated: !retry && !Puzzles.isSolved(p) });
    Z.orientation = other(Z.game.turn);
    this.board.clearDrawings(); this.board.setSysArrows([]);
    if (this.view === 'puzzles') this.refresh(false);
    setTimeout(() => { if (gen !== Z.gen) return; this.puzzleAuto(gen); }, 650);
  },
  puzzleAuto(gen) {
    const Z = this.Z; if (gen !== Z.gen) return;
    const u = Z.puzzle.moves[Z.step]; const ply = Z.game.move(Rules.parseUci(u));
    if (!ply) return;
    Z.step++; Z.viewPly = Z.game.length;
    if (this.view === 'puzzles') { this.refresh(true); Sound.forMove(ply, ply.check, false); }
    Z.state = Z.step >= Z.puzzle.moves.length ? 'solved' : 'solving';
    this.renderPuzzlePanel(); this.board.renderOverlays();
  },
  puzzleMove(mv) {
    const Z = this.Z; if (Z.state !== 'solving') return false;
    const expected = Z.puzzle.moves[Z.step];
    const ply = Z.game.move(mv); if (!ply) { this.refresh(false); return false; }
    const isLast = Z.step === Z.puzzle.moves.length - 1;
    const correct = ply.uci === expected || (isLast && Z.game.chess.in_checkmate());
    Z.viewPly = Z.game.length; this.refresh(true); Sound.forMove(ply, ply.check, false);
    const gen = Z.gen;
    if (!correct) {
      Z.state = 'wrong';
      if (!Z.failed) { Z.failed = true; this.puzzleResult(0); }
      Sound.play('wrong'); this.renderPuzzlePanel();
      setTimeout(() => { if (gen !== Z.gen) return; Z.game.undo(); Z.viewPly = Z.game.length; Z.state = 'solving'; this.refresh(false); this.renderPuzzlePanel(true); }, 700);
      return true;
    }
    Z.step++;
    if (Z.step >= Z.puzzle.moves.length) {
      Z.state = 'solved';
      if (!Z.failed) this.puzzleResult(1);
      Puzzles.markSolved(Z.puzzle);
      Store.save(); setTimeout(() => Sound.play('correct'), 120); this.renderPuzzlePanel(); return true;
    }
    Z.state = 'opp'; this.renderPuzzlePanel();
    setTimeout(() => this.puzzleAuto(gen), 450);
    return true;
  },
  puzzleResult(score) {
    const Z = this.Z, pz = Store.data.puzzle;
    if (score === 1) { pz.streak++; pz.bestStreak = Math.max(pz.bestStreak, pz.streak); } else pz.streak = 0;
    pz.attempts++;
    if (Z.rated) { Z.eloRes = eloUpdate('puzzles', Z.puzzle.rating, score); Z.rated = false; } else Z.eloRes = null;
    Store.save();
  },
  puzzleHint() {
    const Z = this.Z; if (Z.state !== 'solving') return;
    const u = Z.puzzle.moves[Z.step];
    if (!Z.hintUsed) { Z.hintUsed = true; if (!Z.failed) { Z.failed = true; this.puzzleResult(0); } toast(t('pzHintUsed')); }
    Z.hintLevel++;
    if (Z.hintLevel === 1) { this.board.marks = { [u.slice(0, 2)]: 'rgba(247,198,49,.75)' }; this.board.renderOverlays(); }
    else this.board.setSysArrows([{ from: u.slice(0, 2), to: u.slice(2, 4), color: '#5fae3c' }]);
    this.renderPuzzlePanel();
  },
  async puzzleSolution() {
    const Z = this.Z; if (Z.state === 'solved' || Z.state === 'opp') return;
    if (!Z.failed) { Z.failed = true; this.puzzleResult(0); }
    const gen = Z.gen; Z.state = 'showing'; this.renderPuzzlePanel();
    while (Z.step < Z.puzzle.moves.length) {
      await sleep(550); if (gen !== Z.gen) return;
      const ply = Z.game.move(Rules.parseUci(Z.puzzle.moves[Z.step])); Z.step++; Z.viewPly = Z.game.length;
      if (this.view === 'puzzles') { this.refresh(true); if (ply) Sound.forMove(ply, ply.check, false); }
    }
    Z.state = 'solved'; this.renderPuzzlePanel();
  },
  renderPuzzlePanel(fromRetry) {
    const Z = this.Z, p = Z.puzzle; if (!p) return;
    const pz = Store.data.puzzle;
    $('pz-rating').textContent = Store.data.ratings.puzzles.elo; $('pz-streak').textContent = pz.streak; $('pz-solved').textContent = Puzzles.label();
    $('pz-theme').textContent = t('th_' + p.theme); $('pz-info').textContent = `#${p.id} · ${p.rating}`;
    const st = $('pz-status'), ico = $('pz-ico'); st.className = 'puz-status'; ico.className = 'ps-ico' + (Z.orientation === 'b' ? ' b' : ''); ico.textContent = '';
    const side = Z.orientation === 'w' ? t('sideWhite') : t('sideBlack');
    let title = t('pzYourTurn', { side }), sub = t('pzFind');
    if (Z.state === 'solved') { st.classList.add('ok'); ico.className = 'ps-ico ok'; ico.textContent = '✓'; title = t('pzSolved'); sub = Z.eloRes ? `${t('puzzleRating')}: ${Z.eloRes.now} (${Z.eloRes.delta >= 0 ? '+' : ''}${Z.eloRes.delta})` : (Z.failed ? t('pzTryAgain').split('.')[0] : ''); }
    else if (Z.state === 'wrong' || (fromRetry && Z.failed)) { st.classList.add('bad'); ico.className = 'ps-ico bad'; ico.textContent = '✕'; title = t('pzWrong'); sub = Z.eloRes ? `${t('puzzleRating')}: ${Z.eloRes.now} (${Z.eloRes.delta})` : t('pzTryAgain'); }
    else if (Z.state === 'opp' && Z.step > 1) { st.classList.add('ok'); title = t('pzCorrect'); sub = t('pzKeep'); }
    else if (Z.state === 'showing') { title = t('solution'); sub = t('pzWatch'); }
    $('pz-title').textContent = title; $('pz-sub').textContent = sub;
    $('pz-hint').disabled = Z.state !== 'solving'; $('pz-solution').disabled = Z.state === 'solved' || Z.state === 'showing';
  },

  /* ---------- PGN / FEN modal ---------- */
  openIO(tab = 'export') {
    const c = this.view === 'analysis' ? this.A : this.P;
    $('io-fen').value = c.game.fenAt(c.viewPly);
    const res = c === this.P ? (this.P.result ? this.P.result.result : '*') : (this.A.game.importedResult || '*');
    $('io-pgn').value = c === this.P ? c.game.pgn(this.pgnHeaders(this.P, res), res) : c.game.pgn({}, res);
    $('io-err').textContent = ''; this.setIOTab(tab); this.openModal('modal-io');
  },
  setIOTab(tab) { document.querySelectorAll('#io-seg button').forEach(b => b.classList.toggle('active', b.dataset.io === tab)); $('io-export').classList.toggle('hidden', tab !== 'export'); $('io-import').classList.toggle('hidden', tab !== 'import'); },
  parseImport(text) {
    text = (text || '').trim(); if (!text) return { error: t('nothingToImport') };
    const looksFen = /^[rnbqkpRNBQKP1-8]+(\/[rnbqkpRNBQKP1-8]+){7}(\s+[wb](\s+(-|[KQkq]{1,4})(\s+(-|[a-h][36])(\s+\d+(\s+\d+)?)?)?)?)?$/.test(text);
    if (looksFen) { const v = Rules.validateFen(text.split(' ').length === 1 ? text + ' w - - 0 1' : text); if (!v.ok) return { error: `${t('invalidFen')}: ${v.error}` }; return { fen: v.fen, game: new GameState(v.fen) }; }
    const g = new GameState(); if (!g.loadPgn(text)) return { error: t('invalidPgn') };
    return { game: g };
  },
  doImport(toPlay) {
    const r = this.parseImport($('io-input').value);
    if (r.error) { $('io-err').textContent = r.error; return false; }
    this.closeModal('modal-io');
    if (toPlay) { const fen = r.game.fen; Store.data.setup.mode = 'ai'; this.startGame({ fen }); toast(t('fenPlay')); }
    else { this.loadIntoAnalysis(r.game); toast(t('loaded')); }
    return true;
  },
  copyText(text) {
    const done = () => toast(t('copied'));
    try {
      if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) { navigator.clipboard.writeText(text).then(done, () => this.copyFallback(text, done)); return; }
    } catch (_) { /* clipboard API blocked by the host */ }
    this.copyFallback(text, done);
  },
  copyFallback(text, done) { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); let ok = false; try { ta.select(); ok = document.execCommand('copy'); } catch (_) { ok = false; } ta.remove(); if (ok) done(); else toast(t('copyManual')); },

  /* ---------- settings ---------- */
  applyTheme() {
    const s = Store.data.settings; const th = THEMES.find(x => x.id === s.theme) || THEMES[0];
    const R = document.documentElement.style;
    R.setProperty('--sq-light', th.l); R.setProperty('--sq-dark', th.d); R.setProperty('--coord-light', th.d); R.setProperty('--coord-dark', th.l);
  },
  renderSettings() {
    const s = Store.data.settings;
    $('set-name').value = Store.data.name || ''; $('set-name').placeholder = this.myName();
    $('theme-grid').innerHTML = THEMES.map(th => `<button class="opt theme-swatch${s.theme === th.id ? ' sel' : ''}" data-theme="${th.id}"><span class="sw"><span style="background:${th.l}"></span><span style="background:${th.d}"></span><span style="background:${th.d}"></span><span style="background:${th.l}"></span></span><span>${esc(LANG === 'fa' ? th.fa : th.en)}</span></button>`).join('');
    $('pieceset-grid').innerHTML = PIECE_SETS.map(ps => `<button class="opt${s.pieces === ps.id ? ' sel' : ''}" data-pieces="${ps.id}"><div class="piece-prev">${['wK', 'wQ', 'bN', 'bP'].map(k => `<span style="background-image:${PieceArt.url(k, ps.id)}"></span>`).join('')}</div>${esc(LANG === 'fa' ? ps.fa : ps.en)}</button>`).join('');
    $('opt-coords').checked = s.coords; $('opt-legal').checked = s.legal; $('opt-eval').checked = s.evalBar; $('opt-anim').checked = s.anim; $('opt-premove').checked = s.premove; $('opt-autoq').checked = s.autoQueen; $('opt-sound').checked = s.sound;
    const pa = $('an-openings'); pa.innerHTML = `<option value="">${LANG === 'fa' ? 'گشایش‌های محبوب…' : 'Popular openings…'}</option>` + Openings.POPULAR.map((o, i) => `<option value="${i}">${esc(o[0])}</option>`).join('');
  },
  setTheme(id) { Store.data.settings.theme = id; Store.save(); this.applyTheme(); this.renderSettings(); },
  setPieces(id) { Store.data.settings.pieces = id; Store.save(); this.renderSettings(); if (!this.isPage()) this.refresh(false); },
  toggleSound() { Store.data.settings.sound = !Store.data.settings.sound; Store.save(); this.updateSoundUI(); this.renderSettings(); if (Store.data.settings.sound) { Sound.unlock(); Sound.play('move'); } },
  updateSoundUI() {
    const on = Store.data.settings.sound;
    for (const id of ['nav-sound-ico', 'tb-sound-ico']) { const el = document.getElementById(id); if (el) el.outerHTML = icon(on ? 'sound' : 'mute').replace('<svg', `<svg id="${id}"`); }
    $('nav-sound-txt').textContent = on ? t('soundOn') : t('soundOff');
  },
  toggleLang() {
    LANG = LANG === 'fa' ? 'en' : 'fa'; Store.data.settings.lang = LANG; Store.save();
    applyI18n(); this.renderSetup(); this.renderSettings(); this.updateSoundUI(); this.setEngineTag(); this.renderAccountUI();
    if (this.view === 'home') this.renderHome(); else if (this.view === 'profile') this.renderProfile(); else this.refresh(false);
  },

  /* ---------- modals ---------- */
  openModal(id) { $(id).classList.remove('hidden'); },
  closeModal(id) { $(id).classList.add('hidden'); },
  anyModalOpen() { return !!document.querySelector('.modal-bg:not(.hidden)'); },
  confirm(title, msg, yes, no, onYes) {
    $('cf-title').textContent = title; $('cf-msg').textContent = msg; $('cf-yes').textContent = yes; $('cf-no').textContent = no;
    this.confirmCb = onYes; this.openModal('modal-confirm');
  },

  /* ---------- home ---------- */
  renderHome() {
    const d = Store.data, R = d.ratings;
    $('home-avatar').textContent = AVATARS[d.avatar % AVATARS.length]; $('home-name').textContent = this.myName();
    const hu = $('home-user'); hu.textContent = Backend.currentUser() ? '@' + Backend.currentUser().username : t('guestBadge'); hu.classList.toggle('guest', !Backend.currentUser());
    const lg = leagueOf(Math.max(R.bullet.peak, R.blitz.peak, R.rapid.peak)); const le = $('home-league'); le.textContent = lg.label; le.style.color = lg.col;
    const games = R.bullet.games + R.blitz.games + R.rapid.games, wins = R.bullet.wins + R.blitz.wins + R.rapid.wins;
    $('hs-games').textContent = games; $('hs-win').textContent = (games ? Math.round(wins / games * 100) : 0) + '%';
    $('hs-puz').textContent = Puzzles.progress().solved; $('hs-streak').textContent = d.puzzle.bestStreak;
    $('home-ratings').innerHTML = ['bullet', 'blitz', 'rapid', 'puzzles'].map(k => {
      const r = R[k]; const dl = r.delta > 0 ? `<span class="dpos">+${r.delta}</span>` : r.delta < 0 ? `<span class="dneg">${r.delta}</span>` : '—';
      return `<div class="rc" data-rc="${k}"><div class="top"><span style="display:flex;gap:6px;align-items:center">${icon(k === 'puzzles' ? 'puzzle' : k).replace('<svg', '<svg style="width:18px;height:18px;fill:var(--green)"')}${esc(t(k))}</span><span class="mono">${dl}</span></div><div class="elo mono">${r.elo}</div><div class="meta"><span class="mono">${esc(t('peak'))} ${r.peak}</span><span class="mono">${k === 'puzzles' ? Puzzles.label() : r.games + ' ' + esc(t('games'))}</span></div></div>`;
    }).join('');
    this.renderChart();
    const tb = $('recent-body');
    tb.innerHTML = d.recent.length ? d.recent.map((g, i) => `<tr><td style="font-weight:700">${esc(g.opp)}</td><td><span class="res ${g.res}">${esc(t(g.res === 'W' ? 'win' : g.res === 'L' ? 'loss' : 'draw'))}</span></td><td class="mono hide-m">${esc(g.tc)}</td><td class="mono">${g.delta === null || g.delta === undefined ? '—' : g.delta >= 0 ? `<span class="dpos">+${g.delta}</span>` : `<span class="dneg">${g.delta}</span>`}</td><td class="mono hide-m" style="color:var(--dim)">${esc(g.date)}</td><td><button class="btn btn-sec btn-sm" data-recent="${i}">${esc(t('analyzeGame'))}</button></td></tr>`).join('')
      : `<tr><td colspan="6" style="text-align:center;color:var(--dim);padding:20px">${esc(t('noGames'))}</td></tr>`;
    if (typeof Daily !== 'undefined') Daily.paintHome();
  },
  chartCat: 'rapid',
  renderChart() {
    document.querySelectorAll('#chart-tabs button').forEach(b => b.classList.toggle('active', b.dataset.ct === this.chartCat));
    const h = Store.data.ratings[this.chartCat].history; const data = h.length === 1 ? [h[0], h[0]] : h;
    const mn = Math.min(...data) - 20, mx = Math.max(...data) + 20, span = Math.max(40, mx - mn);
    const pts = data.map((v, i) => `${(40 + i / (data.length - 1) * 370).toFixed(1)},${(135 - (v - mn) / span * 115).toFixed(1)}`).join(' ');
    $('elo-chart').innerHTML = `<line x1="40" y1="20" x2="410" y2="20" stroke="#3a3734" stroke-dasharray="3 3"/><line x1="40" y1="78" x2="410" y2="78" stroke="#3a3734" stroke-dasharray="3 3"/><line x1="40" y1="135" x2="410" y2="135" stroke="#3a3734"/>
      <text x="4" y="24" fill="#8b8987" font-size="10">${Math.round(mx)}</text><text x="4" y="139" fill="#8b8987" font-size="10">${Math.round(mn)}</text>
      <polyline points="${pts}" fill="none" stroke="#81b64c" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
  },

  /* ---------- event binding ---------- */
  bindUI() {
    document.addEventListener('click', e => {
      const nav = e.target.closest('[data-nav]'); if (nav) { this.show(nav.dataset.nav); return; }
      const cl = e.target.closest('[data-close]'); if (cl) { this.closeModal(cl.dataset.close); return; }
      const q = e.target.closest('[data-quick]'); if (q) { this.startGame({ quick: q.dataset.quick }); return; }
      const mv = e.target.closest('#movelist [data-ply]'); if (mv) { this.goToPly(+mv.dataset.ply); return; }
      const bt = e.target.closest('[data-bot]'); if (bt) { Store.data.setup.bot = bt.dataset.bot; Store.save(); this.renderSetup(); return; }
      const md = e.target.closest('#mode-seg [data-mode]'); if (md) { Store.data.setup.mode = md.dataset.mode; Store.save(); this.renderSetup(); return; }
      const co = e.target.closest('#color-grid [data-color]'); if (co) { Store.data.setup.color = co.dataset.color; Store.save(); this.renderSetup(); return; }
      const tc = e.target.closest('#panel-setup [data-tc]'); if (tc) { Store.data.setup.tc = tc.dataset.tc; Store.save(); this.renderSetup(); return; }
      const th = e.target.closest('[data-theme]'); if (th) { this.setTheme(th.dataset.theme); return; }
      const ps = e.target.closest('[data-pieces]'); if (ps) { this.setPieces(ps.dataset.pieces); return; }
      const rc = e.target.closest('[data-recent]'); if (rc) { const g = Store.data.recent[+rc.dataset.recent]; const gs = new GameState(); if (g && gs.loadPgn(g.pgn)) { this.loadIntoAnalysis(gs, g.opp || t('analyzeGame')); this.A.viewPly = gs.length; this.refresh(false); this.startReview(); } else toast(t('invalidPgn')); return; }
      const ct = e.target.closest('#chart-tabs [data-ct]'); if (ct) { this.chartCat = ct.dataset.ct; this.renderChart(); return; }
      const io = e.target.closest('#io-seg [data-io]'); if (io) { this.setIOTab(io.dataset.io); return; }
      const rcard = e.target.closest('[data-rc]'); if (rcard) { if (rcard.dataset.rc === 'puzzles') this.show('puzzles'); else { const map = { bullet: '60,0', blitz: '180,2', rapid: '600,0' }; Store.data.setup.tc = map[rcard.dataset.rc]; Store.save(); this.renderSetup(); this.showSetup(); } return; }
    });
    document.querySelectorAll('.modal-bg').forEach(bg => bg.addEventListener('pointerdown', e => { if (e.target === bg && bg.id !== 'modal-confirm') this.closeModal(bg.id); }));
    const on = (id, fn) => $(id).addEventListener('click', fn);
    on('chk-rated', () => { Store.data.setup.rated = $('chk-rated').checked; Store.save(); });
    on('chk-autoflip', () => { Store.data.setup.autoFlip = $('chk-autoflip').checked; Store.save(); });
    on('btn-start', () => this.startGame());
    on('btn-back-game', () => { $('panel-setup').classList.add('hidden'); $('panel-game').classList.remove('hidden'); $('btn-back-game').classList.add('hidden'); });
    on('home-local', () => { Store.data.setup.mode = 'local'; Store.save(); this.renderSetup(); this.showSetup(); });
    on('btn-flip', () => this.flip()); on('pz-flip', () => this.flip());
    on('btn-io', () => this.openIO('export'));
    on('nav-first', () => this.goToPly(0)); on('nav-prev', () => this.step(-1)); on('nav-next', () => this.step(1)); on('nav-last', () => this.goToPly(this.ctx().game.length));
    on('act-takeback', () => this.takeback()); on('act-hint', () => this.hint()); on('act-draw', () => this.offerDraw()); on('act-resign', () => this.resign());
    on('act-review', () => this.startReview());
    const rsp = document.getElementById('review-speed');
    if (rsp) {
      rsp.value = Store.data.settings.reviewSpeed === 'deep' ? 'deep' : 'fast';
      rsp.addEventListener('change', () => { Store.data.settings.reviewSpeed = rsp.value === 'deep' ? 'deep' : 'fast'; Store.save(); });
    }
    on('act-new', () => { if (this.view === 'analysis') { this.loadIntoAnalysis(new GameState()); } else this.showSetup(); });
    on('an-import', () => this.openIO('import'));
    on('an-hint', () => { $('chk-bestarrow').checked = true; this.lastEval = null; this.scheduleEval(); });
    on('chk-bestarrow', () => this.scheduleEval());
    on('an-undo', () => { const A = this.A; if (!A.game.length) return; A.game.truncate(Math.max(0, Math.min(A.viewPly, A.game.length) - 1)); A.viewPly = A.game.length; A.review = null; this.refresh(false); });
    on('an-reset', () => this.loadIntoAnalysis(new GameState()));
    $('an-openings').addEventListener('change', e => { const o = Openings.POPULAR[+e.target.value]; if (!o) return; const g = new GameState(); for (const san of o[1].split(' ')) g.move(san); this.loadIntoAnalysis(g); e.target.value = ''; });
    on('go-review', () => { this.closeModal('modal-gameover'); this.startReview(); });
    on('go-rematch', () => { this.closeModal('modal-gameover'); if (this.P.mode === 'ai' && Store.data.setup.color !== 'r') Store.data.setup.color = other(this.P.userColor); this.startGame(); });
    on('go-new', () => { this.closeModal('modal-gameover'); this.showSetup(); });
    on('cf-yes', () => { this.closeModal('modal-confirm'); const cb = this.confirmCb; this.confirmCb = null; cb && cb(); });
    on('cf-no', () => { this.closeModal('modal-confirm'); this.confirmCb = null; });
    on('io-copy-fen', () => this.copyText($('io-fen').value)); on('io-copy-pgn', () => this.copyText($('io-pgn').value));
    on('io-dl-pgn', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([$('io-pgn').value], { type: 'application/x-chess-pgn' })); a.download = `chessmaster-${Date.now()}.pgn`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); });
    on('io-load', () => this.doImport(false)); on('io-load-play', () => this.doImport(true));
    on('pz-next', () => this.nextPuzzle()); on('pz-retry', () => this.Z.puzzle && this.loadPuzzle(this.Z.puzzle, true)); on('pz-hint', () => this.puzzleHint()); on('pz-solution', () => this.puzzleSolution());
    $('pz-filter').addEventListener('change', () => this.nextPuzzle());
    for (const id of ['nav-settings', 'tb-settings']) on(id, () => { this.renderSettings(); this.openModal('modal-settings'); });
    for (const id of ['nav-sound', 'tb-sound']) on(id, () => this.toggleSound());
    for (const id of ['nav-lang', 'tb-lang']) on(id, () => this.toggleLang());
    on('home-avatar', () => this.setAvatar((Store.data.avatar + 1) % AVATARS.length));
    on('set-name-save', () => { const v = $('set-name').value.trim(); if (v) { this.setDisplayName(v); toast(t('saved')); if (this.view === 'home') this.renderHome(); else this.renderBars(); } });
    const optMap = { 'opt-coords': 'coords', 'opt-legal': 'legal', 'opt-eval': 'evalBar', 'opt-anim': 'anim', 'opt-premove': 'premove', 'opt-autoq': 'autoQueen', 'opt-sound': 'sound' };
    for (const id in optMap) $(id).addEventListener('change', e => {
      Store.data.settings[optMap[id]] = e.target.checked; Store.save();
      if (id === 'opt-sound') this.updateSoundUI();
      if (id === 'opt-coords') this.board.renderSquares();
      if (id === 'opt-premove' && !e.target.checked) this.onPremove(null);
      this.layout(); if (!this.isPage()) this.refresh(false);
    });
    on('set-reset', () => this.confirm(t('resetTitle'), t('resetMsg'), t('yes'), t('cancel'), () => { Store.reset(); this.renderSettings(); this.renderSetup(); this.renderAccountUI(); if (this.view === 'profile') this.renderProfile(); else this.renderHome(); this.closeModal('modal-settings'); }));
    window.addEventListener('keydown', e => {
      const tag = (e.target.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') { document.querySelectorAll('.modal-bg:not(.hidden)').forEach(m => m.id !== 'modal-confirm' && this.closeModal(m.id)); this.board.cancelPromotion(false); return; }
      if (this.anyModalOpen() || this.isPage()) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); this.step(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); this.step(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (this.view !== 'puzzles') this.goToPly(0); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (this.view !== 'puzzles') this.goToPly(this.ctx().game.length); }
      else if (e.key === 'f' || e.key === 'F') this.flip();
    });
    document.addEventListener('visibilitychange', () => this.renderClocks());
  }
};
