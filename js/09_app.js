/* ============================ 12. APP CONTROLLER ============================ */
const $ = id => { const el = document.getElementById(id); if (!el) throw new Error('Missing DOM element #' + id); return el; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const other = c => (c === 'w' ? 'b' : 'w');
function toast(msg, ms = 2200) { const box = document.getElementById('toasts'); if (!box) return; const d = document.createElement('div'); d.className = 'toast'; d.dir = 'auto'; d.textContent = msg; box.appendChild(d); setTimeout(() => d.remove(), ms); }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
const botAvatar = b => `<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="${b.col}"/><circle cx="20" cy="40" r="17" fill="rgba(0,0,0,.18)"/><text x="20" y="22" text-anchor="middle" dominant-baseline="central" font-size="24" fill="#fff" font-family="serif">${b.glyph}</text></svg>`;
const AVATARS = ['♞', '♔', '♕', '♖', '♗', '🦁', '🦅', '⚡'];

const App = {
  view: 'home', evalGen: 0, evalTimer: null, lastEval: null, reviewToken: null, reviewing: false,
  P: null, A: null, Z: null, board: null, clock: null, confirmCb: null,

  /* ---------- boot ---------- */
  init() {
    if (!Store.data) Store.load(null, null); this.syncAccountIntoStore(); LANG = Store.data.settings.lang === 'en' ? 'en' : 'fa';
    PieceArt.init(); Openings.init(); hydrateIcons(); applyI18n();
    this.P = { game: new GameState(), viewPly: 0, orientation: 'w', mode: 'ai', userColor: 'w', bot: BOTS[2], tc: [600, 0], rated: false, started: false, over: false, result: null, premove: null, botGen: 0, thinking: false, review: null, clocks: [], drawPly: -99, customFen: false, hintArrow: null };
    this.A = { game: new GameState(), viewPly: 0, orientation: 'w', review: null };
    this.Z = { puzzle: null, game: new GameState(), viewPly: 0, orientation: 'w', step: 0, state: 'idle', failed: false, hintUsed: false, rated: true, gen: 0, hintLevel: 0 };
    this.clock = new ChessClock({ onTick: () => this.renderClocks(), onFlag: c => this.onFlag(c), onLow: c => this.onLowTime(c) });
    this.board = new BoardView($('board'), {
      movableColor: () => this.movableColor(), premoveColor: () => this.premoveColor(), legalDests: sq => this.legalDests(sq),
      onMove: mv => this.onBoardMove(mv), onPremove: pm => this.onPremove(pm), beforeInteract: () => this.beforeInteract()
    });
    this.applyTheme(); this.bindUI(); this.bindAccountUI(); this.renderSetup(); this.renderSettings(); this.updateSoundUI(); this.renderAccountUI();
    window.addEventListener('resize', () => this.layout());
    if (window.ResizeObserver) new ResizeObserver(() => this.layout()).observe(document.body);
    const startView = (location.hash || '').replace('#', '');
    this.show(['play', 'puzzles', 'analysis', 'profile'].includes(startView) ? startView : 'home');
    this.setEngineTag();
    Engines.player.init().then(() => this.setEngineTag());
    Engines.analyst.init().then(() => { this.setEngineTag(); this.scheduleEval(); });
  },
  setEngineTag() {
    const k = Engines.analyst.kind === 'none' && !Engines.analyst.ready ? (Engines.analyst.readyPromise ? 'loading' : 'none') : Engines.analyst.kind;
    const el = $('eng-tag'); el.className = 'eng-tag ' + (k === 'stockfish' ? 'ok' : k === 'builtin' ? 'fb' : '');
    const build = (Engines.player && Engines.player.buildName) || (Engines.analyst && Engines.analyst.buildName) || '';
    $('eng-tag-txt').textContent = k === 'stockfish' ? (build || t('engineSF')) : k === 'builtin' ? t('engineFB') : k === 'loading' ? t('engineLoading') : t('engineNone');
  },
  onEngineKind() { this.setEngineTag(); },

  /* ---------- context helpers ---------- */
  ctx() { return this.view === 'analysis' ? this.A : this.view === 'puzzles' ? this.Z : this.view === 'daily' ? this.D : this.P; },
  displayFen() { const c = this.ctx(); return c.game.fenAt(c.viewPly); },
  movableColor() {
    if (this.view === 'analysis') return 'both';
    if (this.view === 'puzzles') { const z = this.Z; return z.state === 'solving' ? z.orientation : null; }
    if (this.view === 'daily') { const d = this.D; return d && d.state === 'solving' ? d.orientation : null; }
    if (this.view !== 'play') return null;
    const P = this.P; if (!P.started || P.over) return null;
    if (P.mode === 'local') return 'both';
    return P.game.turn === P.userColor ? P.userColor : null;
  },
  premoveColor() { const P = this.P; if (this.view !== 'play' || !P.started || P.over || P.mode !== 'ai') return null; return P.game.turn !== P.userColor ? P.userColor : null; },
  legalDests(sq) {
    const c = new Chess(this.displayFen());
    return c.moves({ square: sq, verbose: true }).map(m => ({ to: m.to, promotion: !!m.promotion, ep: m.flags.includes('e') }));
  },
  beforeInteract() {
    const c = this.ctx();
    if ((this.view === 'play' || this.view === 'puzzles' || this.view === 'daily') && c.viewPly !== c.game.length) { this.goToPly(c.game.length); }
    return true;
  },
  onBoardMove(mv) {
    if (this.view === 'play') return this.playMove(mv, false);
    if (this.view === 'analysis') return this.analysisMove(mv);
    if (this.view === 'puzzles') return this.puzzleMove(mv);
    if (this.view === 'daily') return this.dailyMove(mv);
  },
  onPremove(pm) {
    const P = this.P; P.premove = pm; this.board.setPremove(pm);
    if (pm) Sound.play('premove');
  },

  /* ---------- navigation ---------- */
  show(view) {
    const prev = this.view; this.view = view;
    if (prev === 'puzzles' && view !== 'puzzles') this.Z.gen++;
    if (prev === 'daily' && view !== 'daily' && this.D) this.D.gen++;
    document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('active', b.dataset.nav === view));
    $('view-home').classList.toggle('hidden', view !== 'home');
    $('view-profile').classList.toggle('hidden', view !== 'profile');
    const lb = $('view-leaderboard'); if (lb) lb.classList.toggle('hidden', view !== 'leaderboard');
    $('view-board').classList.toggle('hidden', this.isPage());
    try { history.replaceState(null, '', view === 'home' ? location.pathname + location.search : '#' + view); } catch (_) { }
    if (view === 'home') { this.renderHome(); if (typeof Daily !== 'undefined') Daily.paintHome(); return; }
    if (view === 'profile') { this.renderProfile(); if (typeof Daily !== 'undefined') Daily.paintProfile(); return; }
    if (view === 'leaderboard') { this.renderLeaderboard(); return; }
    $('panel-setup').classList.toggle('hidden', !(view === 'play' && !this.P.started));
    $('panel-game').classList.toggle('hidden', !(view === 'analysis' || (view === 'play' && this.P.started)));
    $('panel-puzzles').classList.toggle('hidden', view !== 'puzzles');
    const pd = $('panel-daily'); if (pd) pd.classList.toggle('hidden', view !== 'daily');
    $('btn-back-game').classList.add('hidden');
    if (view === 'puzzles' && (!this.Z.puzzle || this.Z.state === 'idle')) this.nextPuzzle();
    if (view === 'daily') this.openDaily();
    this.board.clearDrawings(); this.board.setSysArrows([]); this.board.setBadge(null);
    this.board.setPremove(view === 'play' ? this.P.premove : null);
    this.layout(); this.refresh(false);
  },
  /** Full re-render of the board area for the active context. */
  /** Non-board pages (home dashboard, profile). */
  isPage() { return this.view === 'home' || this.view === 'profile' || this.view === 'leaderboard'; },
  refresh(animate, lastPlyObj) {
    if (this.isPage()) return;
    const c = this.ctx();
    this.board.setOrientation(c.orientation);
    const fen = c.game.fenAt(c.viewPly);
    const ply = c.viewPly > 0 ? c.game.plies[c.viewPly - 1] : null;
    const chk = new Chess(fen); let check = null;
    if (chk.in_check()) { const turn = chk.turn(); for (const sq of chk.SQUARES) { const p = chk.get(sq); if (p && p.type === 'k' && p.color === turn) { check = sq; break; } } }
    this.board.setPosition(fen, { lastMove: ply ? { from: ply.from, to: ply.to } : null, animate: animate && ply ? ply : (animate && lastPlyObj) || null, check });
    if (this.view === 'play') this.board.setPremove(this.P.premove);
    this.renderBars(); this.renderCaptured(); this.renderClocks();
    if (this.view === 'puzzles') this.renderPuzzlePanel();
    else if (this.view === 'daily') this.renderDailyPanel();
    else { this.renderMoveList(); this.renderOpening(); this.renderGamePanel(); this.applyReviewOverlay(); }
    this.scheduleEval();
  },
  goToPly(p) {
    const c = this.ctx(); p = Math.max(0, Math.min(c.game.length, p));
    const forward = p === c.viewPly + 1;
    c.viewPly = p; this.board.clearDrawings(); this.board.setSysArrows([]); if (this.P) this.P.hintArrow = null;
    if (forward && p > 0) { const ply = c.game.plies[p - 1]; Sound.forMove(ply, ply.check, false); }
    this.refresh(forward);
  },
  step(d) { if (this.view === 'puzzles' || this.view === 'daily') return; this.goToPly(this.ctx().viewPly + d); },
  flip() { const c = this.ctx(); c.orientation = other(c.orientation); this.refresh(false); },

  /* ---------- layout / responsive board size ---------- */
  layout() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const showEval = this.view !== 'puzzles' && this.view !== 'daily' && (Store.data.settings.evalBar || this.view === 'analysis');
    const evalW = showEval ? 30 : 0;
    $('evalbar').classList.toggle('hidden', !showEval);
    let size;
    if (vw <= 700) { const W = vw - 10 - evalW; const H = vh - 48 - 62 - 2 * 46 - 18; size = Math.min(W, Math.max(H, 280)); }
    else if (vw <= 1000) { const W = vw - 64 - 24 - evalW; const H = vh - 2 * 50 - 34; size = Math.min(W, Math.max(H, 320)); }
    else { const panel = vw <= 1180 ? 340 : 400; const W = vw - 208 - panel - 20 - 40 - evalW; const H = vh - 2 * 50 - 34; size = Math.min(W, H, 900); }
    size = Math.max(200, Math.floor(size / 8) * 8);
    document.documentElement.style.setProperty('--board-size', size + 'px');
    document.documentElement.style.setProperty('--eval-w', evalW + 'px');
  },

  /* ---------- player bars, captured, clocks ---------- */
  playerFor(color) {
    const v = this.view, P = this.P;
    if (v === 'play' && P.mode === 'ai') return color === P.userColor ? this.me() : { name: P.bot.name, rating: P.bot.elo + (P.bot.plus ? '+' : ''), av: botAvatar(P.bot) };
    if (v === 'play') return { name: color === 'w' ? t('player1') : t('player2'), rating: '', av: color === 'w' ? '♔' : '♚' };
    if (v === 'puzzles') return color === this.Z.orientation ? this.me('puzzles') : { name: LANG === 'fa' ? 'پازل' : 'Puzzle', rating: '', av: '🧩' };
    if (v === 'daily') return color === this.D.orientation ? this.me('puzzles') : { name: t('dailyTitle'), rating: this.D.puzzle ? this.D.puzzle.rating : '', av: icon('calendar') };
    const h = this.A.game.headers || {};
    return { name: (color === 'w' ? h.White : h.Black) || (color === 'w' ? t('sideWhite') : t('sideBlack')), rating: (color === 'w' ? h.WhiteElo : h.BlackElo) || '', av: color === 'w' ? '♔' : '♚' };
  },
  me(cat) { const c = cat || TIME_CATS(this.P.tc[0]); const r = Store.data.ratings[c === 'unlimited' ? 'rapid' : c]; return { name: this.myName(), rating: r ? r.elo : '', av: AVATARS[Store.data.avatar % AVATARS.length] }; },
  renderBars() {
    const c = this.ctx(); const top = other(c.orientation), bot = c.orientation;
    for (const [pre, col] of [['top', top], ['bot', bot]]) {
      const p = this.playerFor(col);
      $(pre + '-name').textContent = p.name; $(pre + '-rating').textContent = p.rating ? `(${p.rating})` : '';
      $(pre + '-av').innerHTML = p.av;
    }
    const thinking = this.view === 'play' && this.P.thinking && !this.P.over;
    $('thinking').classList.toggle('hidden', !thinking);
    // place the thinking dots on the bot's bar
    if (thinking) { const botBar = this.P.userColor === c.orientation ? 'top' : 'bot'; $(botBar + '-name').parentElement.appendChild($('thinking')); }
  },
  renderCaptured() {
    const c = this.ctx(); const fen = c.game.fenAt(c.viewPly);
    const start = { p: 8, n: 2, b: 2, r: 2, q: 1 }; const cnt = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
    for (const ch of fen.split(' ')[0]) { const p = ch.toLowerCase(); if (cnt.w[p] === undefined) continue; cnt[ch === p ? 'b' : 'w'][p]++; }
    const diff = Rules.materialDiff(fen);
    const html = (capturer) => { // pieces of the opposite color that are missing
      const victim = other(capturer); let h = ''; let first = true;
      for (const p of ['p', 'n', 'b', 'r', 'q']) {
        const missing = Math.max(0, start[p] - cnt[victim][p]); if (!missing) continue;
        for (let i = 0; i < missing; i++) { h += `<span class="cp${i === 0 && !first ? ' gap' : ''}" style="background-image:${PieceArt.url(victim + p.toUpperCase())}"></span>`; }
        first = false;
      }
      const adv = capturer === 'w' ? diff : -diff; if (adv > 0) h += `<span class="adv mono">+${adv}</span>`;
      return h;
    };
    $('top-cap').innerHTML = html(other(c.orientation)); $('bot-cap').innerHTML = html(c.orientation);
  },
  renderClocks() {
    const show = this.view === 'play' && this.P.started;
    const c = this.ctx(); const topC = other(c.orientation), botC = c.orientation;
    for (const [id, col] of [['top-clock', topC], ['bot-clock', botC]]) {
      const el = document.getElementById(id); if (!el) continue;
      const unl = this.clock.unlimited;
      el.classList.toggle('unlimited', !show || unl);
      if (!show) continue;
      const ms = this.clock.remaining(col);
      el.querySelector('span').textContent = ChessClock.fmt(ms, unl);
      el.classList.toggle('dark', col === 'b');
      const active = this.clock.running === col; el.classList.toggle('active', active);
      el.classList.toggle('low', !unl && ms < this.clock.lowThreshold() && this.clock.base >= 60 || (!unl && ms <= 0));
    }
  },

  /* ---------- eval bar + live engine ---------- */
  setEvalBar(score, label) {
    const fill = $('eval-fill'), bar = $('evalbar');
    bar.classList.toggle('flip', this.ctx().orientation === 'b');
    const pct = score === null ? 50 : Review.winPct(score);
    fill.style.height = Math.max(0, Math.min(100, pct)) + '%';
    const txt = label || (score ? fmtScore(score).replace('+', '') : '0.0');
    const whiteAhead = !score || scoreToCp(score) >= 0;
    // label sits at the advantaged side's end of the bar
    const whiteEnd = this.ctx().orientation === 'w' ? 'eval-bot' : 'eval-top';
    const blackEnd = whiteEnd === 'eval-bot' ? 'eval-top' : 'eval-bot';
    $(whiteEnd).textContent = whiteAhead ? txt.replace('-', '') : ''; $(blackEnd).textContent = whiteAhead ? '' : txt.replace('-', '');
    bar.dataset.score = score ? JSON.stringify(score) : '';
  },
  scheduleEval() {
    clearTimeout(this.evalTimer);
    this.evalTimer = setTimeout(() => this.runEval(), 40);
  },
  runEval() {
    if (this.isPage() || this.view === 'puzzles') return;
    const c = this.ctx(); const fen = c.game.fenAt(c.viewPly); const chess = new Chess(fen);
    const gen = ++this.evalGen;
    if (chess.in_checkmate()) { this.setEvalBar({ type: 'mate', value: chess.turn() === 'w' ? -1 : 1 }, chess.turn() === 'w' ? '0-1' : '1-0'); this.renderEngineLines(null, fen); return; }
    if (chess.in_draw() || chess.in_stalemate()) { this.setEvalBar({ type: 'cp', value: 0 }, '½'); this.renderEngineLines(null, fen); return; }
    if (c.review && c.review.evals[c.viewPly]) { const e = c.review.evals[c.viewPly]; this.setEvalBar(e.score); }
    if (this.reviewing) return;
    if (!Store.data.settings.evalBar && this.view !== 'analysis') return;
    if (!Engines.analyst.ready) return;
    const turn = chess.turn();
    if (this.lastEval && this.lastEval.fen === fen && this.lastEval.done) { this.setEvalBar(this.lastEval.score); this.renderEngineLines(this.lastEval.lines, fen); return; }
    Engines.analyst.search({ fen, depth: CFG.ANALYSIS_DEPTH, movetime: CFG.ANALYSIS_MOVETIME, multipv: this.view === 'analysis' ? 2 : 1, exclusive: true }, (entry, lines) => {
      if (gen !== this.evalGen) return;
      if (entry.multipv === 1) { const s = whitePOV(entry.score, turn); this.lastEval = { fen, score: s, depth: entry.depth, best: entry.pv[0], lines: lines.slice(), done: false }; if (!(c.review && c.review.evals[c.viewPly])) this.setEvalBar(s); }
      this.renderEngineLines(lines, fen);
    }).then(r => {
      if (gen !== this.evalGen || r.cancelled) return;
      if (r.lines && r.lines[0]) { this.lastEval = { fen, score: whitePOV(r.lines[0].score, turn), depth: r.lines[0].depth, best: r.bestmove, lines: r.lines, done: true }; this.renderEngineLines(r.lines, fen); }
    });
  },
  renderEngineLines(lines, fen) {
    const wrap = $('engine-lines-wrap'); wrap.classList.toggle('hidden', this.view !== 'analysis');
    if (this.view !== 'analysis') return;
    const el = $('engine-lines'); const turn = fen.split(' ')[1];
    if (!lines || !lines.length) { el.innerHTML = `<div class="eline" style="color:var(--dim)">${Engines.analyst.ready ? '—' : esc(t('engineLoading'))}</div>`; this.board.setSysArrows(this.reviewArrow()); return; }
    el.innerHTML = lines.filter(Boolean).slice(0, 2).map(l => {
      const s = whitePOV(l.score, turn); const pos = scoreToCp(s) >= 0;
      const c = new Chess(fen); const sans = [];
      for (const u of l.pv.slice(0, 10)) { const m = c.move(Rules.parseUci(u)); if (!m) break; sans.push(m.san); }
      return `<div class="eline"><span class="es mono ${pos ? 'pos' : 'neg'}">${fmtScore(s)}</span><span class="ep mono">${esc(sans.join(' '))}</span><span style="color:var(--dim);font-size:.7rem">d${l.depth}</span></div>`;
    }).join('');
    const arrows = this.reviewArrow();
    if ($('chk-bestarrow').checked && lines[0] && lines[0].pv[0]) { const u = lines[0].pv[0]; arrows.push({ from: u.slice(0, 2), to: u.slice(2, 4), color: '#4f8fd6', opacity: 0.75 }); }
    this.board.setSysArrows(arrows);
  },

  /* ---------- move list / opening / panel ---------- */
  renderMoveList() {
    const c = this.ctx(), g = c.game, el = $('movelist');
    if (!g.length) { el.innerHTML = `<div class="ml-empty">${esc(t('noMoves'))}</div>`; return; }
    const startTurn = g.startFen.split(' ')[1]; const startNo = +g.startFen.split(' ')[5] || 1;
    const cell = i => { // i = ply index (0-based)
      const p = g.plies[i]; if (!p) return '<span></span>';
      const cls = c.review && c.review.moves[i] ? c.review.moves[i].cls : null;
      const badge = cls && cls !== 'good' && cls !== 'book' && cls !== 'forced' ? badgeSVG(cls) : (cls === 'book' ? badgeSVG('book') : '');
      return `<span class="mv mono${c.viewPly === i + 1 ? ' cur' : ''}" data-ply="${i + 1}">${badge}${esc(p.san)}</span>`;
    };
    let h = '', i = 0, no = startNo;
    if (startTurn === 'b') { h += `<div class="mrow"><span class="mnum mono">${no}.</span><span class="mv mono" style="color:var(--dim)">…</span>${cell(0)}</div>`; i = 1; no++; }
    for (; i < g.length; i += 2, no++) h += `<div class="mrow"><span class="mnum mono">${no}.</span>${cell(i)}${cell(i + 1)}</div>`;
    el.innerHTML = h;
    const cur = el.querySelector('.mv.cur');
    if (cur) { const top = cur.offsetTop - el.offsetTop, bottom = top + cur.offsetHeight; if (top < el.scrollTop || bottom > el.scrollTop + el.clientHeight) el.scrollTop = top - el.clientHeight / 2; }
    else if (c.viewPly === g.length) el.scrollTop = el.scrollHeight;
  },
  renderOpening() {
    const c = this.ctx(); const o = Openings.forGame(c.game, c.viewPly);
    $('op-eco').textContent = o ? o.eco : '—'; $('op-name').textContent = o ? o.name : t('startPos');
    $('op-name').title = o ? o.name : '';
  },
  renderGamePanel() {
    const isPlay = this.view === 'play', P = this.P, c = this.ctx();
    $('play-actions').classList.toggle('hidden', !isPlay); $('an-actions').classList.toggle('hidden', isPlay); $('an-openings').classList.toggle('hidden', isPlay);
    $('chat').classList.toggle('hidden', !(isPlay && P.mode === 'ai'));
    let title;
    if (isPlay) {
      const tc = P.tc[0] ? `${P.tc[0] / 60 >= 1 ? P.tc[0] / 60 : P.tc[0] + 's'} | ${P.tc[1]}` : '∞';
      title = (P.mode === 'ai' ? `${t('vsAI')} · ${P.bot.name}` : t('passPlay')) + ` · ${tc}`;
      if (P.over && P.result) title += ` · ${P.result.result.replace('1/2-1/2', '½-½')}`;
    } else title = t('analysis');
    $('game-title').textContent = title;
    const live = isPlay && P.started && !P.over;
    $('act-takeback').disabled = !live || !P.game.length; $('act-hint').disabled = !live; $('act-draw').disabled = !live; $('act-resign').disabled = !live;
    $('act-review').disabled = this.reviewing || !c.game.length || (isPlay && !P.over);
    $('nav-first').disabled = $('nav-prev').disabled = c.viewPly === 0; $('nav-next').disabled = $('nav-last').disabled = c.viewPly === c.game.length;
    $('an-undo').disabled = isPlay || !c.game.length;
    this.renderReviewBox();
  },

  /* ---------- PLAY: setup ---------- */
  renderSetup() {
    const s = Store.data.setup;
    $('bot-grid').innerHTML = BOTS.map(b => `<button class="opt bot-card${s.bot === b.id ? ' sel' : ''}" data-bot="${b.id}"><span class="avatar">${botAvatar(b)}</span><span><span class="bn" style="display:block">${b.name}</span><span class="be mono">${b.elo}${b.plus ? '+' : ''}</span></span></button>`).join('');
    document.querySelectorAll('#mode-seg button').forEach(b => b.classList.toggle('active', b.dataset.mode === s.mode));
    $('ai-opts').classList.toggle('hidden', s.mode !== 'ai'); $('local-opts').classList.toggle('hidden', s.mode !== 'local'); $('rated-row').classList.toggle('hidden', s.mode !== 'ai');
    document.querySelectorAll('#color-grid .opt').forEach(b => b.classList.toggle('sel', b.dataset.color === s.color));
    document.querySelectorAll('[data-tc]').forEach(b => b.classList.toggle('sel', b.dataset.tc === s.tc));
    $('chk-rated').checked = s.rated; $('chk-autoflip').checked = s.autoFlip;
    $('chk-rated').disabled = s.tc === '0,0'; if (s.tc === '0,0') $('chk-rated').checked = false;
  },
  showSetup() {
    this.show('play');
    $('panel-setup').classList.remove('hidden'); $('panel-game').classList.add('hidden');
    $('btn-back-game').classList.toggle('hidden', !this.P.started);
  },
  startGame({ fen = null, quick = null } = {}) {
    const s = Store.data.setup, P = this.P;
    if (quick) { s.mode = 'ai'; s.tc = quick; Store.save(); }
    P.botGen++; Engines.player.cancelAll(); this.clock.stop(); this.cancelReview();
    let game; try { game = new GameState(fen || CFG.START_FEN); } catch (e) { toast(t('invalidFen')); return false; }
    const [base, inc] = s.tc.split(',').map(Number);
    Object.assign(P, { game, viewPly: game.length, mode: s.mode, bot: BOTS.find(b => b.id === s.bot) || BOTS[2], tc: [base, inc], started: true, over: false, result: null, premove: null, thinking: false, review: null, drawPly: -99, customFen: !!fen, hintArrow: null, autoFlip: s.autoFlip });
    P.userColor = s.mode === 'ai' ? (s.color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : s.color) : 'w';
    P.orientation = s.mode === 'ai' ? P.userColor : (s.autoFlip ? game.turn : 'w');
    P.rated = s.mode === 'ai' && s.rated && base > 0 && !fen;
    this.clock.setup(base, inc); P.clocks = [this.clock.snapshot()];
    this.lastEval = null;
    $('chat').innerHTML = `<span class="avatar" style="width:26px;height:26px">${botAvatar(P.bot)}</span><span><b>${esc(P.bot.name)}:</b> ${esc(t('welcomeChat'))}</span>`;
    this.show('play');
    $('panel-setup').classList.add('hidden'); $('panel-game').classList.remove('hidden');
    this.closeModal('modal-gameover');
    Sound.play('start');
    if (P.mode === 'ai' && game.turn !== P.userColor) this.botMove();
    return true;
  },

  /* ---------- PLAY: moves ---------- */
  playMove(mv, byBot) {
    const P = this.P; if (!P.started || P.over) return false;
    if (!byBot && P.mode === 'ai' && P.game.turn !== P.userColor) return false;
    const ply = P.game.move(mv);
    if (!ply) { Sound.play('illegal'); this.refresh(false); return false; }
    if (P.game.length >= 1) this.clock.punch(ply.color, true);
    P.clocks.push(this.clock.snapshot());
    P.viewPly = P.game.length; P.review = null; P.hintArrow = null;
    const st = P.game.status();
    if (P.mode === 'local' && P.autoFlip && !st.over) P.orientation = P.game.turn;
    this.board.clearDrawings(); this.board.setSysArrows([]);
    this.refresh(true);
    Sound.forMove(ply, ply.check, st.over);
    if (st.over) { this.endGame(st); return true; }
    if (P.mode === 'ai') {
      if (P.game.turn !== P.userColor) this.botMove();
      else if (P.premove) this.executePremove();
    }
    return true;
  },
  executePremove() {
    const P = this.P, pm = P.premove; P.premove = null; this.board.setPremove(null);
    if (!pm || P.over || P.game.turn !== P.userColor) return;
    const legal = P.game.legalFrom(pm.from).filter(m => m.to === pm.to);
    if (!legal.length) { this.board.deselect(); return; }
    const gen = P.botGen;
    setTimeout(() => { if (gen === P.botGen && !P.over && P.game.turn === P.userColor) this.playMove({ from: pm.from, to: pm.to, promotion: legal[0].promotion ? (pm.promotion || 'q') : undefined }, false); }, 30);
  },
  async botMove() {
    const P = this.P; const gen = ++P.botGen; const fen = P.game.fen; const bot = P.bot; const botColor = P.game.turn;
    P.thinking = true; this.renderBars();
    const t0 = performance.now();
    await Engines.player.init();
    if (gen !== P.botGen || P.over || P.game.fen !== fen) return;
    const legal = P.game.allLegal(); if (!legal.length) return;
    const remaining = this.clock.unlimited ? Infinity : this.clock.remaining(botColor);
    let uci = null;
    if (bot.rnd > 0 && Math.random() < bot.rnd) {
      // weak personas: occasionally play a "human" random move, preferring captures and checks
      const juicy = legal.filter(m => m.captured || m.san.includes('+'));
      const pool = juicy.length && Math.random() < 0.5 ? juicy : legal;
      const m = pool[Math.floor(Math.random() * pool.length)]; uci = Rules.uci(m);
    } else {
      const movetime = Math.max(40, Math.min(bot.movetime, remaining === Infinity ? bot.movetime : remaining / 35));
      const r = await Engines.player.search({ fen, depth: bot.depth || undefined, movetime: Math.round(movetime), skill: bot.skill, elo: bot.elo >= 1400 && !bot.plus ? bot.elo : null, newGame: P.game.length < 2 });
      if (gen !== P.botGen || P.over || P.game.fen !== fen) return;
      uci = r.bestmove;
      if (!uci || !legal.some(m => Rules.uci(m) === uci || Rules.uci(m) === uci.slice(0, 4) + (uci[4] || ''))) { const m = legal[Math.floor(Math.random() * legal.length)]; uci = Rules.uci(m); }
    }
    // realistic thinking delay scaled to the clock
    let target;
    if (remaining === Infinity) target = 350 + Math.random() * 900;
    else target = Math.min(2600, Math.max(120, remaining / 45)) * (0.55 + Math.random() * 0.8);
    if (P.game.length < 4) target = Math.min(target, 500);
    const wait = target - (performance.now() - t0);
    if (wait > 0) await sleep(wait);
    if (gen !== P.botGen || P.over || P.game.fen !== fen) return;
    P.thinking = false;
    this.playMove(Rules.parseUci(uci), true);
    if (Math.random() < 0.12 && !P.over) this.botChat();
  },
  botChat() {
    const fa = ['حرکت جالبی بود!', 'بذار فکر کنم…', 'مراقب شاهت باش!', 'هوم، موقعیت پیچیده شد.', 'مرکز صفحه مهمه!'];
    const en = ['Interesting move!', 'Let me think…', 'Watch your king!', 'Hmm, it is getting sharp.', 'The center matters!'];
    const arr = LANG === 'fa' ? fa : en; const P = this.P;
    $('chat').innerHTML = `<span class="avatar" style="width:26px;height:26px">${botAvatar(P.bot)}</span><span><b>${esc(P.bot.name)}:</b> ${esc(arr[Math.floor(Math.random() * arr.length)])}</span>`;
  },
  takeback() {
    const P = this.P; if (!P.started || P.over || !P.game.length) { toast(t('takebackOnlyYours')); return; }
    let steps = 1;
    if (P.mode === 'ai') {
      if (P.game.turn === P.userColor) { if (P.game.length < 2) { toast(t('takebackOnlyYours')); return; } steps = 2; }
      else steps = 1;
    }
    P.botGen++; Engines.player.cancelAll(); P.thinking = false; P.premove = null; this.board.setPremove(null);
    for (let i = 0; i < steps; i++) P.game.undo();
    P.clocks.length = P.game.length + 1;
    this.clock.pause(); this.clock.restore(P.clocks[P.clocks.length - 1]);
    if (P.game.length >= 1) this.clock.start(P.game.turn);
    if (P.rated) { P.rated = false; toast(t('unrated')); }
    P.viewPly = P.game.length; P.review = null; this.lastEval = null;
    if (P.mode === 'local' && P.autoFlip) P.orientation = P.game.turn;
    this.refresh(false);
    if (P.mode === 'ai' && P.game.turn !== P.userColor) this.botMove();
  },
  async hint() {
    const P = this.P; if (!P.started || P.over) return;
    if (P.mode === 'ai' && P.game.turn !== P.userColor) { toast(t('hintNotYourTurn')); return; }
    if (P.viewPly !== P.game.length) this.goToPly(P.game.length);
    const fen = P.game.fen; let best = null;
    if (this.lastEval && this.lastEval.fen === fen && this.lastEval.depth >= 10 && this.lastEval.best) best = this.lastEval.best;
    else {
      await Engines.analyst.init();
      const r = await Engines.analyst.search({ fen, depth: 14, movetime: 1200, exclusive: true });
      if (P.game.fen !== fen || P.over) return;
      best = r.bestmove || (r.lines[0] && r.lines[0].pv[0]);
      this.scheduleEval();
    }
    if (!best) return;
    if (P.rated && P.mode === 'ai') { P.rated = false; toast(t('unrated')); }
    P.hintArrow = { from: best.slice(0, 2), to: best.slice(2, 4), color: '#5fae3c' };
    this.board.setSysArrows([P.hintArrow]);
  },
  offerDraw() {
    const P = this.P; if (!P.started || P.over) return;
    if (P.game.length - P.drawPly < 6) { toast(t('drawTooSoon')); return; }
    P.drawPly = P.game.length;
    if (P.mode === 'local') {
      const side = P.game.turn === 'w' ? t('sideWhite') : t('sideBlack');
      this.confirm(t('drawQ'), t('drawMsgLocal', { side }), t('accept'), t('decline'), () => this.endGame({ over: true, winner: null, result: '1/2-1/2', reason: 'agreement' }));
      return;
    }
    // AI decides from the engine's evaluation (from the bot's point of view)
    const botColor = other(P.userColor);
    const ev = this.lastEval && this.lastEval.fen === P.game.fen ? scoreToCp(this.lastEval.score) : 0;
    const botEval = botColor === 'w' ? ev : -ev;
    const accept = botEval <= -120 || (Math.abs(botEval) <= 25 && P.game.length >= 40) || (!Rules.canMate(P.game.fen, botColor) && botEval <= 50);
    if (accept) { toast(t('drawAccepted')); this.endGame({ over: true, winner: null, result: '1/2-1/2', reason: 'agreement' }); }
    else toast(t('drawDeclined', { bot: P.bot.name }));
  },
  resign() {
    const P = this.P; if (!P.started || P.over) return;
    this.confirm(t('resignQ'), t('resignMsg'), t('resign'), t('cancel'), () => {
      if (P.over) return;
      const loser = P.mode === 'ai' ? P.userColor : P.game.turn; const w = other(loser);
      this.endGame({ over: true, winner: w, result: w === 'w' ? '1-0' : '0-1', reason: 'resign' });
    });
  },
  onFlag(color) {
    const P = this.P; if (!P.started || P.over) return;
    const opp = other(color);
    if (!Rules.canMate(P.game.fen, opp)) this.endGame({ over: true, winner: null, result: '1/2-1/2', reason: 'timeoutvsinsufficient' });
    else this.endGame({ over: true, winner: opp, result: opp === 'w' ? '1-0' : '0-1', reason: 'timeout' });
    Sound.play('end');
  },
  onLowTime(color) { const P = this.P; if (P.mode === 'local' || color === P.userColor) { Sound.play('lowtime'); } },
  endGame(st) {
    const P = this.P; if (P.over) return;
    P.over = true; P.result = st; P.thinking = false; P.premove = null; this.board.setPremove(null);
    P.botGen++; Engines.player.cancelAll(); this.clock.stop();
    let elo = null; const cat = TIME_CATS(P.tc[0]);
    const userRes = st.winner === null ? 'D' : P.mode === 'ai' ? (st.winner === P.userColor ? 'W' : 'L') : (st.winner === 'w' ? 'W' : 'L');
    if (P.mode === 'ai' && P.rated && cat !== 'unlimited') elo = eloUpdate(cat, P.bot.elo, userRes === 'W' ? 1 : userRes === 'L' ? 0 : 0.5);
    const hdr = this.pgnHeaders(P, st.result);
    const rec = { id: 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), opp: P.mode === 'ai' ? `${P.bot.name} (${P.bot.elo}${P.bot.plus ? '+' : ''})` : t('passPlay'), res: P.mode === 'ai' ? userRes : (st.winner === null ? 'D' : st.winner === 'w' ? 'W' : 'L'), side: P.mode === 'ai' ? P.userColor : 'w', tc: P.tc[0] ? `${P.tc[0] / 60}+${P.tc[1]}` : '∞', cat, delta: elo ? elo.delta : null, date: new Date().toISOString().slice(0, 10), moves: Math.ceil(P.game.length / 2), pgn: P.game.pgn(hdr, st.result) };
    Store.data.recent.unshift(rec); if (Store.data.recent.length > 30) Store.data.recent.length = 30;
    Store.save();
    try { const sg = Backend.saveGame(Store.owner, rec); if (sg && sg.catch) sg.catch(e => console.info('[backend] saveGame deferred:', e && e.message)); } catch (_) { }
    // modal
    const titleKey = st.winner === null ? 'drawn' : P.mode === 'ai' ? (st.winner === P.userColor ? 'youWon' : 'youLost') : (st.winner === 'w' ? 'whiteWins' : 'blackWins');
    $('go-ico').textContent = st.winner === null ? '🤝' : (P.mode === 'ai' && st.winner !== P.userColor ? '🏳️' : '🏆');
    $('go-title').textContent = t(titleKey);
    $('go-reason').textContent = (st.winner === null ? '' : (st.winner === 'w' ? t('whiteWins') : t('blackWins')) + ' ') + t('r_' + st.reason);
    const eb = $('go-elo'); eb.classList.toggle('hidden', !elo);
    if (elo) eb.innerHTML = `${t(cat)}: ${elo.old} → <span class="${elo.delta >= 0 ? 'dpos' : 'dneg'}">${elo.now} (${elo.delta >= 0 ? '+' : ''}${elo.delta})</span>`;
    this.refresh(false);
    setTimeout(() => { if (P.over && P.result === st) this.openModal('modal-gameover'); }, 450);
  },
  pgnHeaders(P, result) {
    const me = this.myName(), botName = `${P.bot.name} (ChessMaster AI ${P.bot.elo}${P.bot.plus ? '+' : ''})`;
    const W = P.mode === 'ai' ? (P.userColor === 'w' ? me : botName) : t('player1');
    const B = P.mode === 'ai' ? (P.userColor === 'b' ? me : botName) : t('player2');
    const h = { White: W, Black: B, Result: result, TimeControl: P.tc[0] ? `${P.tc[0]}+${P.tc[1]}` : '-' };
    const o = Openings.forGame(P.game, P.game.length); if (o) { h.ECO = o.eco; h.Opening = o.name; }
    if (P.result) h.Termination = t('r_' + P.result.reason);
    return h;
  },
