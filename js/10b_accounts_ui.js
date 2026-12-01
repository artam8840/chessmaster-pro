/* ============================ 12b. ACCOUNTS UI (switcher, log in / sign up / import, profile page) ============================ */
Object.assign(App, {
  authBusy: false, suAvatar: 0,
  myName() { return Store.data.name || (Backend.currentUser() ? Backend.currentUser().displayName : t('guestName')); },
  /** Keep the per-account data's display name/avatar in sync with the account record. */
  syncAccountIntoStore() { const u = Backend.currentUser(); if (!u) return; let ch = false; if (Store.data.name !== u.displayName) { Store.data.name = u.displayName; ch = true; } if (Store.data.avatar !== u.avatar) { Store.data.avatar = u.avatar; ch = true; } if (ch) Store.save(); },
  setAvatar(i) {
    Store.data.avatar = i; Store.save(); if (Backend.currentUser()) Backend.updateProfile(Backend.currentUser().id, { avatar: i }).then(() => this.renderAccountUI());
    this.renderAccountUI(); if (this.view === 'home') this.renderHome(); else if (this.view === 'profile') this.renderProfile(); else this.renderBars();
  },
  setDisplayName(v) {
    v = String(v).trim().slice(0, 24); if (!v) return;
    Store.data.name = v; Store.save(); if (Backend.currentUser()) Backend.updateProfile(Backend.currentUser().id, { displayName: v }).then(() => this.renderAccountUI());
    this.renderAccountUI();
  },
  avatarGlyph(i) { return AVATARS[(Math.abs(+i) || 0) % AVATARS.length]; },
  renderAccountUI() {
    const u = Backend.currentUser();
    $('acct-av').textContent = this.avatarGlyph(Store.data.avatar);
    $('acct-name').textContent = this.myName();
    $('acct-sub').textContent = u ? '@' + u.username : t('guestBadge');
    $('tb-acct-av').textContent = this.avatarGlyph(Store.data.avatar);
    $('acct-chip').classList.toggle('guest', !u);
    try { applyStorageWarning(); } catch (_) { }
  },
  renderAvatarGrid(el, sel) { el.innerHTML = AVATARS.map((a, i) => `<button type="button" class="av-opt${i === sel ? ' sel' : ''}" data-av="${i}" aria-label="avatar ${i + 1}">${a}</button>`).join(''); },

  /* ---------- switcher ---------- */
  async openAccounts() {
    const cur = Backend.currentUser(); let users = []; try { users = await Backend.listAccounts(); } catch (_) { users = cur ? [cur] : []; }
    const row = (u) => {
      const isCur = u ? cur && cur.id === u.id : !cur;
      const name = u ? u.displayName : t('guestName'), sub = u ? '@' + u.username : t('guestRowSub');
      return `<button class="acct-row${isCur ? ' current' : ''}" data-acct="${u ? esc(u.id) : 'guest'}"><span class="avatar">${esc(this.avatarGlyph(u ? u.avatar : guestAv))}</span><span class="acct-txt"><span class="acct-name">${esc(name)}</span><span class="acct-sub mono">${esc(sub)}</span></span>${isCur ? `<span class="cur-tag">${esc(t('currentAcct'))}</span>` : `<span class="go-tag">${esc(u ? t('switchTo') : t('useGuest'))}</span>`}</button>`;
    };
    let guestAv = 0; try { guestAv = cur ? (await Backend.getUserData(null)).avatar : Store.data.avatar; } catch (_) { guestAv = 0; }
    this.accountRows = users;
    $('acct-list').innerHTML = users.map(row).join('') + row(null);
    $('ac-logout').classList.toggle('hidden', !cur);
    this.renderAccountUI(); this.openModal('modal-accounts');
  },
  onAccountRow(id) {
    const cur = Backend.currentUser();
    if (id === 'guest') { if (!cur) { this.closeModal('modal-accounts'); return; } this.guardSwitch(async () => { await Backend.logOut(); await this.applyAccount(); this.closeModal('modal-accounts'); toast(t('nowGuest')); }); return; }
    if (cur && cur.id === id) { this.closeModal('modal-accounts'); this.show('profile'); return; }
    const u = (this.accountRows || []).find(x => x.id === id); this.closeModal('modal-accounts'); this.openAuth('login', u ? u.username : '');
  },
  /** Switching accounts mid-game: confirm, then abandon the game cleanly (no rating change). */
  guardSwitch(fn) {
    const P = this.P;
    if (P.started && !P.over && P.game.length > 0) { this.confirm(t('abandonTitle'), t('abandonMsg'), t('abandonYes'), t('cancel'), () => fn()); return; }
    fn();
  },
  abandonAll() {
    const P = this.P;
    P.botGen++; P.thinking = false; P.premove = null; P.hintArrow = null;
    try { this.clock.stop(); } catch (_) { }
    Engines.player.cancelAll(); Engines.analyst.cancelAll(); this.evalGen++; this.cancelReview();
    P.started = false; P.over = false; P.result = null; P.review = null; P.game = new GameState(); P.viewPly = 0; P.clocks = [];
    this.Z.gen++; this.Z.puzzle = null; this.Z.state = 'idle'; this.Z.game = new GameState(); this.Z.viewPly = 0;
    this.A.game = new GameState(); this.A.viewPly = 0; this.A.review = null;
    try { this.board.setPremove(null); this.board.cancelPromotion(false); this.board.clearDrawings(); this.board.setSysArrows([]); this.board.setBadge(null); } catch (_) { }
    const th = document.getElementById('thinking'); if (th) th.classList.add('hidden');
    for (const id of ['modal-gameover', 'modal-io', 'modal-settings', 'modal-confirm']) this.closeModal(id);
  },
  /** Load the active account's (or guest's) data and re-apply every per-user setting. */
  async applyAccount(view = 'home') {
    this.abandonAll();
    const u = Backend.currentUser(); let data = null;
    try { data = await Backend.getUserData(u && u.id); } catch (e) { console.info('[accounts] could not load user data:', e && e.message); data = null; }
    Store.load(data, u && u.id); this.syncAccountIntoStore();
    LANG = Store.data.settings.lang === 'en' ? 'en' : 'fa';
    applyI18n(); this.applyTheme(); this.renderSetup(); this.renderSettings(); this.updateSoundUI(); this.renderAccountUI(); this.setEngineTag();
    try { this.board.renderSquares(); } catch (_) { }
    this.layout(); this.show(view);
  },

  /* ---------- log in / sign up / import ---------- */
  async openAuth(tab = 'login', username = '') {
    for (const id of ['li-err', 'su-err', 'im-err']) $(id).textContent = '';
    $('li-pass').value = ''; $('su-user').value = ''; $('su-name').value = ''; $('su-pass').value = ''; $('su-pass2').value = ''; $('im-pass').value = ''; $('im-text').value = ''; $('im-file').value = '';
    if (username) $('li-user').value = username;
    let first = true, gp = false; try { first = (await Backend.listAccounts()).length === 0; gp = await Backend.guestHasProgress(); } catch (_) { }
    $('su-adopt-row').classList.toggle('hidden', !gp); $('su-adopt').checked = gp && first;
    this.suAvatar = Backend.currentUser() ? 0 : (Store.data.avatar || 0); this.renderAvatarGrid($('su-av-grid'), this.suAvatar);
    this.setAuthTab(tab); this.renderAccountUI(); this.openModal('modal-auth');
    setTimeout(() => { try { (tab === 'login' ? (username ? $('li-pass') : $('li-user')) : tab === 'signup' ? $('su-user') : $('im-file')).focus({ preventScroll: true }); } catch (_) { } }, 30);
  },
  setAuthTab(tab) {
    document.querySelectorAll('#au-seg [data-au]').forEach(b => b.classList.toggle('active', b.dataset.au === tab));
    $('au-login').classList.toggle('hidden', tab !== 'login'); $('au-signup').classList.toggle('hidden', tab !== 'signup'); $('au-import').classList.toggle('hidden', tab !== 'import');
    $('au-title').textContent = t(tab === 'login' ? 'logInTitle' : tab === 'signup' ? 'signUpTitle' : 'importTitle');
  },
  setBusy(btnId, busy) { const b = $(btnId); b.disabled = busy; b.classList.toggle('busy', busy); this.authBusy = busy; },
  errText(code, extra) { return t(code, extra); },
  async doLogin() {
    if (this.authBusy) return;
    const user = $('li-user').value.trim(), pass = $('li-pass').value, remember = $('li-remember').checked;
    if (!user || !pass) { $('li-err').textContent = t('errFillAll'); return; }
    this.setBusy('li-btn', true); $('li-err').textContent = t('checking');
    let r; try { r = await Backend.logIn(user, pass, remember); } catch (e) { r = { ok: false, error: 'errGeneric' }; }
    this.setBusy('li-btn', false);
    if (!r.ok) { $('li-err').textContent = r.error === 'errLocked' ? t('errLocked', { s: r.wait }) : t(r.error) + (r.wait ? ' ' + t('errLocked', { s: r.wait }) : ''); $('li-pass').value = ''; return; }
    // the login already switched Backend.currentUser(); apply it (abandoning any running game was confirmed before opening)
    this.closeModal('modal-auth'); await this.applyAccount('home'); toast(t('welcomeUser', { name: this.myName() }));
  },
  async doSignup() {
    if (this.authBusy) return;
    const args = { username: $('su-user').value.trim(), displayName: $('su-name').value.trim(), password: $('su-pass').value, confirm: $('su-pass2').value, avatar: this.suAvatar, remember: $('su-remember').checked, adoptGuest: !$('su-adopt-row').classList.contains('hidden') && $('su-adopt').checked, lang: LANG };
    const pre = Backend.validateUsername(args.username) || Backend.validatePassword(args.password, args.confirm);
    if (pre) { $('su-err').textContent = t(pre); return; }
    this.setBusy('su-btn', true); $('su-err').textContent = t('checking');
    let r; try { r = await Backend.signUp(args); } catch (e) { r = { ok: false, error: 'errGeneric' }; }
    this.setBusy('su-btn', false);
    if (!r.ok) { $('su-err').textContent = t(r.error); return; }
    this.closeModal('modal-auth'); await this.applyAccount('home'); toast(t('accountCreated', { name: this.myName() }));
  },
  async readImportText() {
    const f = $('im-file').files && $('im-file').files[0];
    if (f) { try { return await f.text(); } catch (_) { return await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(String(fr.result || '')); fr.onerror = () => res(''); fr.readAsText(f); }); } }
    return $('im-text').value.trim();
  },
  async doImportAccount(replace = false) {
    if (this.authBusy) return;
    const text = await this.readImportText(); if (!text) { $('im-err').textContent = t('errImportEmpty'); return; }
    const p = Backend.parseExport(text); if (!p.ok) { $('im-err').textContent = t(p.error); return; }
    if (p.file.kind === 'guest') {
      this.confirm(t('importGuestTitle'), t('importGuestMsg'), t('importData'), t('cancel'), async () => { await Backend.importGuest(p.file); await Backend.logOut(); this.closeModal('modal-auth'); await this.applyAccount('profile'); toast(t('importDone')); });
      return;
    }
    const pass = $('im-pass').value; if (!pass) { $('im-err').textContent = t('errFillAll'); return; }
    this.setBusy('im-btn', true); $('im-err').textContent = t('checking');
    let r; try { r = await Backend.importAccount(p.file, pass, { replace, remember: true }); } catch (e) { r = { ok: false, error: 'errGeneric' }; }
    this.setBusy('im-btn', false);
    if (!r.ok && r.error === 'needReplace') { $('im-err').textContent = ''; this.confirm(t('importReplaceTitle'), t('importReplaceMsg', { u: p.file.account.username }), t('importReplaceYes'), t('cancel'), () => this.doImportAccount(true)); return; }
    if (!r.ok) { $('im-err').textContent = t(r.error); return; }
    this.closeModal('modal-auth'); await this.applyAccount('profile'); toast(t('importDone'));
  },

  /* ---------- profile page ---------- */
  renderProfile() {
    const u = Backend.currentUser(), d = Store.data, R = d.ratings;
    $('pf-avatar').textContent = this.avatarGlyph(d.avatar); $('pf-name').textContent = this.myName();
    const ut = $('pf-user'); ut.textContent = u ? '@' + u.username : t('guestBadge'); ut.classList.toggle('guest', !u);
    let since = ''; if (u && u.created) { try { since = t('memberSince', { d: new Date(u.created).toLocaleDateString(LANG === 'fa' ? 'fa-IR' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' }) }); } catch (_) { since = ''; } }
    $('pf-since').textContent = since;
    const games = R.bullet.games + R.blitz.games + R.rapid.games, wins = R.bullet.wins + R.blitz.wins + R.rapid.wins;
    $('pf-hero-stats').innerHTML = [[games, t('totalGames'), ''], [(games ? Math.round(wins / games * 100) : 0) + '%', t('winRate'), 'var(--green)'], [R.puzzles.elo, t('puzzleRating'), '#f7a531'], [d.puzzle.bestStreak, t('bestStreak'), '#5d9be0']]
      .map(([v, l, c]) => `<div class="hs"><div class="v mono"${c ? ` style="color:${c}"` : ''}>${esc(v)}</div><div class="l">${esc(l)}</div></div>`).join('');
    const rows = ['bullet', 'blitz', 'rapid'].map(k => { const r = R[k]; return `<tr><td style="font-weight:700">${esc(t(k))}</td><td class="mono">${r.elo}</td><td class="mono">${r.peak}</td><td class="mono">${r.games}</td><td class="mono">${r.games ? Math.round(r.wins / r.games * 100) : 0}%</td></tr>`; }).join('')
      + `<tr><td style="font-weight:700">${esc(t('puzzles'))}</td><td class="mono">${R.puzzles.elo}</td><td class="mono">${R.puzzles.peak}</td><td class="mono">${Puzzles.label()}</td><td class="mono">${esc(t('streak'))} ${d.puzzle.streak}</td></tr>`;
    $('pf-stats').innerHTML = `<thead><tr><th></th><th>${esc(t('rating'))}</th><th>${esc(t('peak'))}</th><th>${esc(t('totalGames'))}</th><th>${esc(t('winRate'))}</th></tr></thead><tbody>${rows}</tbody>`;
    this.paintProfileChart(this._pfCat || 'rapid');
    this.paintProfileGames();
    $('pf-dname').value = d.name || ''; $('pf-dname').placeholder = this.myName();
    this.renderAvatarGrid($('pf-av-grid'), d.avatar % AVATARS.length);
    $('pf-guest').classList.toggle('hidden', !!u); $('pf-pw-form').classList.toggle('hidden', !u); $('pf-acct-actions').classList.toggle('hidden', !u);
    $('pf-pw-user').value = u ? u.username : ''; $('pf-pw-err').textContent = '';
    this.renderAccountUI();
    this.loadCloudRatings();
    if (typeof Daily !== 'undefined') Daily.paintProfile();
  },
  paintProfileChart(cat) {
    this._pfCat = cat;
    document.querySelectorAll('#pf-chart-tabs button').forEach(b => b.classList.toggle('active', b.dataset.pfCat === cat));
    const hist = (Store.data.ratings[cat] && Store.data.ratings[cat].history) || [cat === 'puzzles' ? 1200 : 1500];
    const data = hist.length === 1 ? [hist[0], hist[0]] : hist;
    const mn = Math.min(...data) - 20, mx = Math.max(...data) + 20, span = Math.max(40, mx - mn);
    const pts = data.map((v, i) => `${(40 + i / (data.length - 1) * 370).toFixed(1)},${(135 - (v - mn) / span * 115).toFixed(1)}`).join(' ');
    const svg = document.getElementById('pf-chart'); if (!svg) return;
    svg.innerHTML = `<line x1="40" y1="20" x2="410" y2="20" stroke="#3a3734" stroke-dasharray="3 3"/><line x1="40" y1="78" x2="410" y2="78" stroke="#3a3734" stroke-dasharray="3 3"/><line x1="40" y1="135" x2="410" y2="135" stroke="#3a3734"/>
      <text x="4" y="24" fill="#8b8987" font-size="10">${Math.round(mx)}</text><text x="4" y="139" fill="#8b8987" font-size="10">${Math.round(mn)}</text>
      <polyline points="${pts}" fill="none" stroke="#81b64c" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
  },
  gameRecordPgn(rec) {
    if (rec && rec.pgn) return rec.pgn;
    if (!rec || !Array.isArray(rec.moves) || !rec.moves.length) return '';
    const g = new GameState();
    for (const u of rec.moves) { const mv = Rules.parseUci(u); if (mv) g.move(mv); }
    const whiteWon = rec.res === 'W' ? rec.side !== 'b' : rec.res === 'L' ? rec.side === 'b' : null;
    const result = whiteWon == null ? '1/2-1/2' : whiteWon ? '1-0' : '0-1';
    return g.pgn({ White: rec.side === 'b' ? (rec.opp || 'White') : 'Player', Black: rec.side === 'b' ? 'Player' : (rec.opp || 'Black') }, result);
  },
  paintProfileGames() {
    const rows = Store.data.recent || [];
    const table = document.getElementById('pf-games'); if (!table) return;
    const can = typeof this.startReview === 'function';
    let whiteW = 0, whiteN = 0, blackW = 0, blackN = 0;
    rows.forEach(g => { if (g.side === 'b') { blackN++; if (g.res === 'W') blackW++; } else { whiteN++; if (g.res === 'W') whiteW++; } });
    const color = document.getElementById('pf-color-stats');
    if (color) color.textContent = `${t('asWhite')}: ${whiteN ? Math.round(whiteW / whiteN * 100) : 0}% (${whiteW}/${whiteN}) · ${t('asBlack')}: ${blackN ? Math.round(blackW / blackN * 100) : 0}% (${blackW}/${blackN})`;
    table.innerHTML = rows.length ? `<tbody>${rows.map((g, i) => `<tr>
      <td style="font-weight:700">${esc(g.opp || '')}</td>
      <td><span class="res ${g.res || ''}">${esc(g.res === 'W' ? t('win') : g.res === 'L' ? t('loss') : t('draw'))}</span></td>
      <td class="mono">${g.delta == null ? '—' : (g.delta >= 0 ? '+' : '') + g.delta}</td>
      <td class="mono hide-m">${esc(g.tc || '')}</td>
      <td class="mono hide-m">${esc(g.date || '')}</td>
      <td><button type="button" class="btn btn-sec btn-sm" data-replay="${i}">${esc(t('replay'))}</button>
      ${can ? `<button type="button" class="btn btn-sec btn-sm" data-analyze="${i}">${esc(t('review'))}</button>` : ''}
      <button type="button" class="btn btn-sec btn-sm" data-pgn="${i}">PGN</button></td></tr>`).join('')}</tbody>` : `<tbody><tr><td style="text-align:center;color:var(--dim);padding:16px">${esc(t('noGames'))}</td></tr></tbody>`;
  },
  openGameRecord(rec, analyze) {
    const g = new GameState();
    let ok = false;
    if (rec.pgn && g.loadPgn(rec.pgn)) ok = true;
    if (!g.length && Array.isArray(rec.moves)) { for (const u of rec.moves) { const mv = Rules.parseUci(u); if (mv) g.move(mv); } ok = g.length > 0; }
    if (!ok) { toast(t('invalidPgn')); return; }
    this.loadIntoAnalysis(g, rec.opp || '');
    this.A.viewPly = 0; this.refresh(false);
    if (analyze) this.startReview();
  },
  async loadCloudRatings() {
    const note = document.getElementById('pf-rating-note'); if (!note) return;
    const cloud = Backend.kind === 'supabase' && Backend.api && Backend.currentUser();
    if (!cloud) { note.classList.add('hidden'); return; }
    try {
      const rows = await Backend.api.rest('GET', 'player_ratings?select=category,rating,rd,games,wins,losses,draws,peak&user_id=eq.' + Backend.currentUser().id);
      note.classList.add('hidden');
      if (!Array.isArray(rows)) return;
      const by = {}; rows.forEach(r => { by[r.category] = r; });
      document.querySelectorAll('#pf-stats tbody tr').forEach(tr => {
        const name = tr.cells[0] && tr.cells[0].textContent;
        const cat = ['bullet', 'blitz', 'rapid', 'puzzles'].find(k => t(k) === name);
        const row = cat && by[cat];
        if (!row || !tr.cells[1]) return;
        tr.cells[1].textContent = Glicko2.show(row);
        if (tr.cells[2]) tr.cells[2].textContent = Glicko2.provisional(row) ? '?' : String(Math.round(row.peak));
      });
    } catch (e) {
      const blob = String((e && e.code) || '') + ' ' + String((e && e.message) || '');
      const denied = e && (e.status === 401 || e.status === 403 || blob.indexOf('42501') >= 0 || /permission denied/i.test(blob));
      if (denied) { note.classList.add('hidden'); return; }
      note.textContent = t('ratingServerPending');
      note.classList.remove('hidden');
    }
  },
  async doChangePassword() {
    const u = Backend.currentUser(); if (!u || this.authBusy) return;
    const cur = $('pf-pw-cur').value, nw = $('pf-pw-new').value, nw2 = $('pf-pw-new2').value;
    if (!cur || !nw || !nw2) { $('pf-pw-err').textContent = t('errFillAll'); return; }
    this.setBusy('pf-pw-btn', true); $('pf-pw-err').textContent = t('checking');
    let r; try { r = await Backend.changePassword(u.id, cur, nw, nw2); } catch (e) { r = { ok: false, error: 'errGeneric' }; }
    this.setBusy('pf-pw-btn', false);
    if (!r.ok) { $('pf-pw-err').textContent = t(r.error); return; }
    $('pf-pw-cur').value = $('pf-pw-new').value = $('pf-pw-new2').value = ''; $('pf-pw-err').textContent = ''; toast(t('pwChanged'));
  },
  async exportJson() { Store.save(); const u = Backend.currentUser(); return JSON.stringify(await Backend.exportAccount(u ? u.id : null, Store.data), null, 1); },
  async downloadExport() {
    const u = Backend.currentUser(), json = await this.exportJson();
    try {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = `chessmaster-${u ? u.username : 'guest'}-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); setTimeout(() => { try { URL.revokeObjectURL(a.href); } catch (_) { } a.remove(); }, 800);
      toast(t('exportDone'));
    } catch (_) { this.copyText(json); }
  },
  /** Generic password prompt; onOk(password) returns a Promise<{ok, error}>. */
  promptPassword(title, msg, okLabel, onOk) {
    $('pw-title').textContent = title; $('pw-msg').textContent = msg; $('pw-ok').textContent = okLabel; $('pw-input').value = ''; $('pw-err').textContent = '';
    this.pwCb = onOk; this.openModal('modal-pw'); setTimeout(() => { try { $('pw-input').focus({ preventScroll: true }); } catch (_) { } }, 30);
  },
  async submitPw() {
    if (!this.pwCb || this.authBusy) return; const v = $('pw-input').value; if (!v) { $('pw-err').textContent = t('errFillAll'); return; }
    this.setBusy('pw-ok', true); $('pw-err').textContent = t('checking');
    let r; try { r = await this.pwCb(v); } catch (e) { r = { ok: false, error: 'errGeneric' }; }
    this.setBusy('pw-ok', false);
    if (!r || !r.ok) { $('pw-err').textContent = t((r && r.error) || 'errGeneric'); return; }
    this.pwCb = null; this.closeModal('modal-pw');
  },
  deleteAccountFlow() {
    const u = Backend.currentUser(); if (!u) return;
    this.guardSwitch(() => this.promptPassword(t('deleteTitle'), t('deleteMsg', { u: u.username }), t('deleteYes'), async pw => {
      const r = await Backend.deleteAccount(u.id, pw);
      if (r.ok) { await this.applyAccount('home'); toast(t('accountDeleted')); }
      return r;
    }));
  },

  bindAccountUI() {
    const on = (id, fn) => $(id).addEventListener('click', fn);
    on('acct-chip', () => this.openAccounts()); on('tb-acct', () => this.openAccounts());
    on('ac-profile', () => { this.closeModal('modal-accounts'); this.show('profile'); });
    on('ac-login', () => { this.closeModal('modal-accounts'); this.guardSwitch(() => this.openAuth('login')); });
    on('ac-signup', () => { this.closeModal('modal-accounts'); this.guardSwitch(() => this.openAuth('signup')); });
    on('ac-logout', () => { this.closeModal('modal-accounts'); this.guardSwitch(async () => { await Backend.logOut(); await this.applyAccount('home'); toast(t('loggedOut')); }); });
    $('acct-list').addEventListener('click', e => { const r = e.target.closest('[data-acct]'); if (!r) return; const id = r.dataset.acct; if (id !== 'guest' && !(Backend.currentUser() && Backend.currentUser().id === id)) { this.guardSwitch(() => this.onAccountRow(id)); } else this.onAccountRow(id); });
    $('au-seg').addEventListener('click', e => { const b = e.target.closest('[data-au]'); if (b) this.setAuthTab(b.dataset.au); });
    document.querySelectorAll('[data-au-go]').forEach(b => b.addEventListener('click', () => this.setAuthTab(b.dataset.auGo)));
    on('au-guest', async () => { this.closeModal('modal-auth'); if (Backend.currentUser()) { await Backend.logOut(); await this.applyAccount('home'); } });
    $('au-login').addEventListener('submit', e => { e.preventDefault(); this.doLogin(); });
    $('au-signup').addEventListener('submit', e => { e.preventDefault(); this.doSignup(); });
    $('au-import').addEventListener('submit', e => { e.preventDefault(); this.doImportAccount(false); });
    $('su-av-grid').addEventListener('click', e => { const b = e.target.closest('[data-av]'); if (!b) return; this.suAvatar = +b.dataset.av; this.renderAvatarGrid($('su-av-grid'), this.suAvatar); });
    $('pf-av-grid').addEventListener('click', e => { const b = e.target.closest('[data-av]'); if (b) this.setAvatar(+b.dataset.av); });
    on('pf-avatar', () => this.setAvatar((Store.data.avatar + 1) % AVATARS.length));
    on('pf-dname-save', () => { const v = $('pf-dname').value.trim(); if (!v) { $('pf-dname').focus(); return; } this.setDisplayName(v); this.renderProfile(); toast(t('saved')); });
    $('pf-pw-form').addEventListener('submit', e => { e.preventDefault(); this.doChangePassword(); });
    on('pf-export', () => this.downloadExport());
    document.getElementById('pf-chart-tabs').addEventListener('click', e => { const b = e.target.closest('[data-pf-cat]'); if (b) this.paintProfileChart(b.dataset.pfCat); });
    document.getElementById('pf-games').addEventListener('click', e => {
      const replay = e.target.closest('[data-replay]'); const analyze = e.target.closest('[data-analyze]'); const pgn = e.target.closest('[data-pgn]');
      const idx = replay ? +replay.dataset.replay : analyze ? +analyze.dataset.analyze : pgn ? +pgn.dataset.pgn : -1;
      if (idx < 0) return;
      const rec = Store.data.recent[idx]; if (!rec) return;
      if (pgn) {
        const text = this.gameRecordPgn(rec); if (!text) { toast(t('invalidPgn')); return; }
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/x-chess-pgn' })); a.download = 'chessmaster-game.pgn'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
        return;
      }
      this.openGameRecord(rec, !!analyze);
    });
    document.getElementById('pf-download-all').addEventListener('click', () => {
      const text = (Store.data.recent || []).map(r => this.gameRecordPgn(r)).filter(Boolean).join('\n\n');
      if (!text) { toast(t('noGames')); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/x-chess-pgn' })); a.download = 'chessmaster-games.pgn'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    });
    on('pf-copy-export', async () => this.copyText(await this.exportJson()));
    on('pf-import', () => this.guardSwitch(() => this.openAuth('import')));
    on('pf-signup', () => this.guardSwitch(() => this.openAuth('signup')));
    on('pf-login', () => this.guardSwitch(() => this.openAuth('login')));
    on('pf-logout', () => this.guardSwitch(async () => { await Backend.logOut(); await this.applyAccount('home'); toast(t('loggedOut')); }));
    on('pf-delete', () => this.deleteAccountFlow());
    // clear stale errors as soon as the user edits a field
    for (const [form, err] of [['au-login', 'li-err'], ['au-signup', 'su-err'], ['au-import', 'im-err'], ['pf-pw-form', 'pf-pw-err'], ['pw-form', 'pw-err']]) $(form).addEventListener('input', () => { if (!this.authBusy) $(err).textContent = ''; });
    $('pw-form').addEventListener('submit', e => { e.preventDefault(); this.submitPw(); });
    on('pw-cancel', () => { this.pwCb = null; this.closeModal('modal-pw'); });
    // keep tabs in sync: another tab logged out/deleted the active account
    if (typeof Backend.onSessionLost === 'function') Backend.onSessionLost(async () => { await this.applyAccount('home'); toast(t('accountGone')); });
  }
});
