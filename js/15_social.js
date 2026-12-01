/* Leaderboard and the daily puzzle.
   The calendar day is Asia/Tehran (UTC+3:30, no daylight saving). Everyone
   shares that civil date, so the puzzle index is the same on every device.
   A rating with RD of 110 or more is provisional: it is not given a rank. */
const TEHRAN_MS = (3 * 60 + 30) * 60 * 1000;
const Daily = {
  RD_RANKED: 110,
  dayKey(date) {
    const d = date instanceof Date ? date : new Date(date);
    return new Date(d.getTime() + TEHRAN_MS).toISOString().slice(0, 10);
  },
  nextMidnight(date) {
    const day = this.dayKey(date || new Date());
    const [y, m, dd] = day.split('-').map(Number);
    return Date.UTC(y, m - 1, dd + 1) - TEHRAN_MS;
  },
  shift(day, n) {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
  },
  slot(day, total) {
    const [y, m, d] = day.split('-').map(Number);
    const n = Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(2020, 0, 1)) / 86400000);
    const t = total > 0 ? total : 1;
    return ((n % t) + t) % t;
  },
  apply(results, day, outcome) {
    const next = Object.assign({}, results || {});
    if (next[day] !== 'solved' && next[day] !== 'failed') next[day] = outcome;
    return next;
  },
  streak(results, today) {
    const res = results || {};
    if (res[today] === 'failed') return 0;
    let cursor = res[today] === 'solved' ? today : this.shift(today, -1);
    let n = 0;
    while (res[cursor] === 'solved') { n++; cursor = this.shift(cursor, -1); }
    return n;
  },
  best(results) {
    const days = Object.keys(results || {}).filter(d => results[d] === 'solved').sort();
    let best = 0, run = 0, prev = null;
    for (const d of days) {
      run = prev && this.shift(prev, 1) === d ? run + 1 : 1;
      if (run > best) best = run;
      prev = d;
    }
    return best;
  },
  state() {
    const bag = (Store.data && Store.data.daily) || { results: {}, best: 0 };
    const today = this.dayKey(new Date());
    const results = bag.results || {};
    return {
      day: today,
      outcome: results[today] || '',
      streak: this.streak(results, today),
      best: Math.max(bag.best || 0, this.best(results)),
      results
    };
  },
  countdown(now) {
    const at = now || new Date();
    const ms = Math.max(0, this.nextMidnight(at) - at.getTime());
    const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
    const p = n => (n < 10 ? '0' : '') + n;
    return p(h) + ':' + p(m) + ':' + p(s);
  },
  formatDay(day) {
    const [y, m, d] = day.split('-').map(Number);
    try {
      return new Intl.DateTimeFormat(typeof LANG !== 'undefined' && LANG === 'fa' ? 'fa-IR' : 'en-US', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d, 12)));
    } catch (_) { return day; }
  },
  streakLine(streak, best) {
    return icon('flame') + '<span class="tabnums">' + streak + '</span> ' + t('dailyStreak') + ' · ' + t('dailyBest') + ' <span class="tabnums">' + best + '</span>';
  },
  async puzzleFor(day) {
    const idx = await Puzzles.ensureIndex();
    const total = (idx && idx.total) || (typeof PUZZLES !== 'undefined' ? PUZZLES.length : 1);
    const slot = this.slot(day, total);
    if (!idx) return PUZZLES[slot % PUZZLES.length];
    for (const band of idx.bands) {
      const list = await Puzzles.ensureBand(band.id);
      const hit = list.find(p => p.n === slot);
      if (hit) return hit;
    }
    return PUZZLES[slot % PUZZLES.length];
  },
  paintCountdown() {
    const html = esc(t('dailyNext')) + ' <span class="tabnums">' + this.countdown() + '</span>';
    const a = document.getElementById('daily-home-count'); if (a) a.innerHTML = html;
    const b = document.getElementById('daily-count'); if (b) b.innerHTML = html;
  },
  paintHome() {
    const s = this.state();
    const el = document.getElementById('daily-home-streak'); if (el) el.innerHTML = this.streakLine(s.streak, s.best);
    const sub = document.getElementById('daily-home-sub');
    if (sub) {
      const key = s.outcome === 'solved' ? 'dailySolved' : s.outcome === 'failed' ? 'dailyFailed' : 'dailyWaiting';
      sub.textContent = t(key) + (Backend.currentUser() ? '' : ' · ' + t('dailyGuest'));
    }
    this.paintCountdown();
  },
  paintProfile() {
    const s = this.state();
    const el = document.getElementById('pf-daily');
    if (el) el.innerHTML = this.streakLine(s.streak, s.best);
  },
  saveLocal(outcome) {
    const today = this.dayKey(new Date());
    const bag = Store.data.daily || { results: {}, best: 0 };
    bag.results = this.apply(bag.results, today, outcome);
    bag.best = Math.max(bag.best || 0, this.best(bag.results));
    Store.data.daily = bag;
    Store.save();
    return this.state();
  },
  async push(outcome) {
    const local = this.saveLocal(outcome);
    if (!(Backend.currentUser() && Backend.kind === 'supabase' && Backend.api)) return local;
    try {
      const res = await Backend.api.rpc('daily_mark', { p_outcome: outcome });
      if (res && res.ok) return res;
    } catch (e) { if (!(cloudMissing(e))) console.info('[daily] kept on this device', e && e.message); }
    return local;
  }
};

function cloudMissing(e) {
  const blob = String((e && e.code) || '') + ' ' + String((e && e.message) || '') + ' ' + String((e && e.status) || '');
  return e && (e.status === 404 || e.status === 401 || e.status === 403 || /42501|PGRST202|PGRST205|not found|missing rpc/i.test(blob));
}

Object.assign(App, {
  D: { game: new GameState(), viewPly: 0, orientation: 'w', state: 'idle', puzzle: null, failed: false, gen: 0, locked: '' },
  lbKind: 'blitz',
  async renderLeaderboard() {
    this._lbGen = (this._lbGen || 0) + 1; const gen = this._lbGen;
    const note = $('lb-note'), table = $('lb-table'), prov = $('lb-prov'), wrap = $('lb-prov-wrap'), you = $('lb-you');
    document.querySelectorAll('#lb-tabs button').forEach(b => b.classList.toggle('active', b.dataset.lb === this.lbKind));
    if (you) you.textContent = '';
    if (!(Backend.capabilities && Backend.capabilities.cloud && Backend.api)) {
      if (note) { note.textContent = t('lbOffline'); note.classList.remove('hidden'); }
      if (table) table.innerHTML = '';
      if (wrap) wrap.classList.add('hidden');
      return;
    }
    let data = null, missing = false;
    try { data = await Backend.api.rpc('leaderboard', { p_kind: this.lbKind, p_limit: 100 }); }
    catch (e) { missing = cloudMissing(e); if (!missing) console.info('[leaderboard]', e && e.message); }
    if (gen !== this._lbGen) return;
    const signedIn = !!(Backend.currentUser && Backend.currentUser());
    if (!data || data.ok === false || missing) {
      if (note) { note.textContent = t(missing ? 'lbMissing' : 'lbOffline'); note.classList.remove('hidden'); }
      if (table) table.innerHTML = '';
      if (wrap) wrap.classList.add('hidden');
      return;
    }
    if (note) {
      note.textContent = signedIn ? '' : t('lbGuest');
      note.classList.toggle('hidden', signedIn);
    }
    const head = `<thead><tr><th>${esc(t('lbRank'))}</th><th>${esc(t('lbPlayer'))}</th><th>${esc(t('rating'))}</th><th>${esc(t('lbGames'))}</th><th class="hide-m">${esc(t('lbPeak'))}</th></tr></thead>`;
    const row = r => `<tr class="${signedIn && r.you ? 'lb-me' : ''}${r.provisional ? ' lb-prov' : ''}"><td class="tabnums">${r.rank == null ? '—' : r.rank}</td><td><span class="avatar" style="width:28px;height:28px;font-size:16px">${esc(App.avatarGlyph(r.avatar || 0))}</span> ${esc(r.display_name || r.username || '')} <span class="ltr" style="color:var(--dim)">@${esc(r.username || '')}</span></td><td class="tabnums">${r.provisional ? '?' : r.rating}</td><td class="tabnums">${r.games}</td><td class="tabnums hide-m">${r.peak}</td></tr>`;
    const rows = data.rows || [];
    if (table) table.innerHTML = head + '<tbody>' + (rows.length ? rows.map(row).join('') : `<tr><td colspan="5" class="lb-empty">${esc(t('lbEmpty'))}</td></tr>`) + '</tbody>';
    const extra = data.provisional_rows || [];
    if (wrap) wrap.classList.toggle('hidden', !extra.length);
    if (prov) prov.innerHTML = extra.length ? head + '<tbody>' + extra.map(row).join('') + '</tbody>' : '';
    if (you) {
      if (!signedIn || !data.me) you.textContent = signedIn && !data.me ? t('lbUnranked') : '';
      else if (data.me.provisional) you.textContent = t('lbUnranked');
      else you.textContent = t('lbYou') + ' ' + data.me.rank;
    }
  },
  async openDaily() {
    const D = this.D; D.gen++; const gen = D.gen;
    const day = Daily.dayKey(new Date());
    let puzzle;
    try { puzzle = await Daily.puzzleFor(day); }
    catch (_) { puzzle = PUZZLES[Daily.slot(day, PUZZLES.length)]; }
    if (gen !== D.gen) return;
    const st = Daily.state();
    Object.assign(D, { puzzle, game: new GameState(puzzle.fen), viewPly: 0, step: 0, state: 'opp', failed: st.outcome === 'failed', locked: st.outcome, gen });
    D.orientation = other(D.game.turn);
    this.board.clearDrawings(); this.board.setSysArrows([]);
    if (this.view === 'daily') this.refresh(false);
    setTimeout(() => { if (gen !== D.gen) return; this.dailyAuto(gen); }, 650);
    this.renderDailyPanel();
  },
  dailyAuto(gen) {
    const D = this.D; if (gen !== D.gen || !D.puzzle) return;
    const ply = D.game.move(Rules.parseUci(D.puzzle.moves[D.step]));
    if (!ply) return;
    D.step++; D.viewPly = D.game.length;
    if (this.view === 'daily') { this.refresh(true); Sound.forMove(ply, ply.check, false); }
    D.state = D.step >= D.puzzle.moves.length ? 'solved' : 'solving';
    this.renderDailyPanel();
  },
  dailyMove(mv) {
    const D = this.D; if (D.state !== 'solving' || !D.puzzle) return false;
    const expected = D.puzzle.moves[D.step];
    const ply = D.game.move(mv); if (!ply) { this.refresh(false); return false; }
    const isLast = D.step === D.puzzle.moves.length - 1;
    const correct = ply.uci === expected || (isLast && D.game.chess.in_checkmate());
    D.viewPly = D.game.length; this.refresh(true); Sound.forMove(ply, ply.check, false);
    const gen = D.gen;
    if (!correct) {
      D.state = 'wrong';
      if (!D.locked) { D.locked = 'failed'; D.failed = true; Daily.push('failed').then(() => this.renderDailyPanel()); }
      Sound.play('wrong'); this.renderDailyPanel();
      setTimeout(() => { if (gen !== D.gen) return; D.game.undo(); D.viewPly = D.game.length; D.state = 'solving'; this.refresh(false); this.renderDailyPanel(); }, 700);
      return true;
    }
    D.step++;
    if (D.step >= D.puzzle.moves.length) {
      D.state = 'solved';
      if (!D.locked) { D.locked = 'solved'; Daily.push('solved').then(() => { Daily.paintHome(); this.renderDailyPanel(); }); }
      setTimeout(() => Sound.play('correct'), 120);
      this.renderDailyPanel();
      return true;
    }
    D.state = 'opp'; this.renderDailyPanel();
    setTimeout(() => this.dailyAuto(gen), 450);
    return true;
  },
  renderDailyPanel() {
    const D = this.D, s = Daily.state();
    const status = $('daily-status');
    const outcome = D.locked || s.outcome;
    if (status) status.textContent = outcome === 'solved' ? t('dailySolved') : outcome === 'failed' ? t('dailyFailed') : t('dailyWaiting');
    const meta = $('daily-meta');
    if (meta && D.puzzle) meta.innerHTML = esc(Daily.formatDay(s.day)) + ' · ' + Daily.streakLine(s.streak, s.best) + ' · <span class="tabnums">' + D.puzzle.rating + '</span>';
    Daily.paintCountdown();
  }
});

document.addEventListener('click', e => {
  const tab = e.target.closest && e.target.closest('#lb-tabs [data-lb]');
  if (tab && window.App) { App.lbKind = tab.dataset.lb; App.renderLeaderboard(); }
  if (e.target.closest && e.target.closest('#daily-open')) App.show('daily');
});
setInterval(() => { try { Daily.paintCountdown(); } catch (_) { } }, 1000);
