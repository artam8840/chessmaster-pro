/* ============================ 14. ONLINE PLAY (matchmaking, friend link, synced clocks) ============================
   Live games go through Supabase RPCs. Both clients validate with chess.js; the server
   rejects illegal moves too. Premoves, hints and the live engine are off for these games. */
const Online = {
  waiting: false, stopWait: false, pollTimer: null, unlisten: null, lastVersion: -1, pending: false,
  install() {
    const wrap = (name, fn) => { const prev = App[name].bind(App); App[name] = function () { return fn.call(this, prev, arguments); }; };
    wrap('startGame', function (prev, args) {
      const opts = args[0] || {};
      if (opts.onlineGame) return Online.attach(opts.onlineGame);
      if (Store.data.setup.mode === 'online' && !opts.quick) {
        if (this._onlineRematch) { this._onlineRematch = false; return Online.rematch(); }
        return Online.findMatch();
      }
      return prev(opts);
    });
    wrap('playMove', function (prev, args) {
      if (this.P && this.P.mode === 'online' && this.P.started && !this.P.over && !args[1]) return Online.userMove(args[0]);
      return prev(args[0], args[1]);
    });
    wrap('premoveColor', function (prev) { if (this.P && this.P.mode === 'online') return null; return prev(); });
    wrap('hint', function (prev) { if (this.P && this.P.mode === 'online' && this.P.started && !this.P.over) { toast(t('onlineNoHelp')); return; } return prev(); });
    wrap('takeback', function (prev) { if (this.P && this.P.mode === 'online') { toast(t('onlineNoTakeback')); return; } return prev(); });
    wrap('offerDraw', function (prev) { if (this.P && this.P.mode === 'online') return Online.offerDraw(); return prev(); });
    wrap('resign', function (prev) { if (this.P && this.P.mode === 'online') return Online.resign(); return prev(); });
    wrap('onFlag', function (prev, args) { if (this.P && this.P.mode === 'online') { Online.pulse(); return; } return prev(args[0]); });
    wrap('runEval', function (prev) {
      if (this.view === 'play' && this.P && this.P.mode === 'online' && this.P.started && !this.P.over) return;
      return prev();
    });
    wrap('layout', function (prev) {
      prev();
      if (this.view === 'play' && this.P && this.P.mode === 'online' && this.P.started && !this.P.over) $('evalbar').classList.add('hidden');
    });
    wrap('renderSetup', function (prev) {
      prev();
      const online = Store.data.setup.mode === 'online';
      const box = document.getElementById('online-opts'); if (box) box.classList.toggle('hidden', !online);
      const span = document.querySelector('#btn-start span');
      if (span) span.textContent = online ? t('findMatch') : t('startGame');
    });
    wrap('renderGamePanel', function (prev) {
      prev();
      const P = this.P;
      if (this.view === 'play' && P && P.mode === 'online') {
        const tc = P.tc[0] ? `${P.tc[0] / 60 >= 1 && P.tc[0] % 60 === 0 ? P.tc[0] / 60 : P.tc[0] + 's'} | ${P.tc[1]}` : '∞';
        let title = t('online') + ' · ' + tc;
        if (P.over && P.result) title += ' · ' + P.result.result.replace('1/2-1/2', '½-½');
        $('game-title').textContent = title;
        $('act-takeback').disabled = true; $('act-hint').disabled = true;
        $('chat').classList.add('hidden');
      }
    });
    wrap('playerFor', function (prev, args) {
      const color = args[0]; const P = this.P;
      if (this.view === 'play' && P && P.mode === 'online' && P.online) {
        const o = P.online;
        const mine = color === P.userColor;
        const name = color === 'w' ? o.whiteName : o.blackName;
        const rating = color === 'w' ? o.whiteRating : o.blackRating;
        return { name: mine ? this.myName() : (name || t('opponent')), rating: rating || '', av: mine ? AVATARS[Store.data.avatar % AVATARS.length] : (color === 'w' ? '♔' : '♚') };
      }
      return prev(color);
    });
    wrap('applyAccount', async function (prev, args) {
      const r = await prev(args[0]);
      if (Backend.currentUser() && Online.cloudOn() && new URLSearchParams(location.search).get('friend') && !(App.P && App.P.mode === 'online' && App.P.started && !App.P.over)) Online.consumeFriend();
      return r;
    });
    wrap('abandonAll', function (prev) {
      const P = this.P;
      if (P && P.mode === 'online' && P.started && !P.over && P.online) Online.resignNow();
      Online.stop();
      return prev();
    });
    const _i18n = applyI18n;
    applyI18n = function () {
      _i18n();
      const cloud = Backend.capabilities && Backend.capabilities.cloud;
      document.querySelectorAll('[data-i18n="deviceOnly"]').forEach(el => { el.textContent = t(cloud ? 'cloudAccounts' : 'deviceOnly'); });
      try { applyStorageWarning(); } catch (_) { }
      Online.paint();
    };
    const _auth = App.setAuthTab.bind(App);
    App.setAuthTab = function (tab) {
      _auth(tab);
      if (tab === 'signup' && Backend.capabilities && Backend.capabilities.cloud) $('au-title').textContent = t('signUpTitleCloud');
      if (tab === 'login' && Backend.capabilities && Backend.capabilities.cloud) $('au-title').textContent = t('logInTitleCloud');
    };
    document.getElementById('go-rematch').addEventListener('click', () => { if (App.P && App.P.mode === 'online') App._onlineRematch = true; }, true);
    const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
    on('online-cancel', () => Online.cancelWait());
    on('btn-friend', () => Online.createFriend());
    on('btn-copy-link', () => Online.copyFriend());
    on('online-draw-yes', () => Online.respondDraw(true));
    on('online-draw-no', () => Online.respondDraw(false));
    on('home-online', () => { Store.data.setup.mode = 'online'; Store.save(); App.renderSetup(); App.showSetup(); });
    window.addEventListener('chessmaster:ready', () => Online.onReady());
    document.addEventListener('click', e => {
      const hit = e.target && e.target.closest && e.target.closest('#cloud-retry, .cloud-retry-btn');
      if (hit && typeof window.__cmCloudRetry === 'function') window.__cmCloudRetry();
    });
    Online.paint();
  },
  paint() {
    if (typeof window.__cmPaintCloudBanner === 'function') window.__cmPaintCloudBanner();
    const c = document.getElementById('online-cancel'); if (c) c.textContent = t('cancel');
    const y = document.getElementById('online-draw-yes'); if (y) y.textContent = t('accept');
    const n = document.getElementById('online-draw-no'); if (n) n.textContent = t('decline');
  },
  cloudOn() { return Backend.kind === 'supabase' && Backend.capabilities && Backend.capabilities.cloud; },
  api() {
    let b = Backend;
    // the router forwards, but the cloud api lives on the active backend. Reach it if present.
    if (b.api) return b.api;
    return null;
  },
  async rpc(name, args) {
    const fn = Backend.rpc || (Backend.api && Backend.api.rpc);
    // Cloud backend is behind the router. Expose rpc by calling through a stashed api.
    if (Online._api) return Online._api.rpc(name, args);
    throw new Error('no api');
  },
  requireLogin() {
    const d = window.__cmCloudDiag || {};
    const code = d.code || (window.__cmCloudBanner === 'unconfigured' ? 'not-configured' : 'not-cloud');
    if (!Online.cloudOn()) {
      const key = window.__cmCloudBanner === 'timeout' ? 'cloudTimeout' : window.__cmCloudBanner === 'network' ? 'cloudNetwork' : window.__cmCloudBanner === 'http' ? 'cloudHttp' : window.__cmCloudBanner === 'unconfigured' ? 'cloudOff' : 'cloudDown';
      toast(t(key, { status: d.status || '?' }) + ' [' + code + ']');
      return false;
    }
    if (!Backend.currentUser()) { toast(t('onlineNeedLogin')); App.openAuth('login'); return false; }
    Online._api = Online.findApi();
    if (!Online._api) { toast(t('cloudDown') + ' [no-api]'); return false; }
    return true;
  },
  findApi() {
    return (typeof Backend !== 'undefined' && Backend.api) || window.__cmCloudApi || null;
  },
  tcParam() {
    const tc = (Store.data.setup.tc || '600,0').split(',').map(Number);
    return tc[0] + '+' + (tc[1] || 0);
  },
  async findMatch() {
    if (!Online.requireLogin()) return false;
    if (Online.waiting) return false;
    Online.waiting = true; Online.stopWait = false;
    Online.showWait(t('waitingOpp'));
    try {
      while (!Online.stopWait) {
        const res = await Online.rpc('join_queue', { p_tc: Online.tcParam() });
        if (res && res.status === 'paired' && res.game_id) {
          const full = await Online.rpc('fetch_game', { p_game: res.game_id });
          Online.hideWait();
          if (full && full.game) return Online.attach(full.game);
          return false;
        }
        await sleep(700);
      }
    } catch (e) { toast(t('errGeneric')); }
    finally { Online.waiting = false; Online.hideWait(); }
    return false;
  },
  async cancelWait() {
    Online.stopWait = true;
    try { if (Online._api) await Online.rpc('cancel_queue', {}); } catch (_) { }
    Online.hideWait();
  },
  showWait(msg) {
    const el = document.getElementById('online-wait'); if (!el) return;
    el.classList.remove('hidden');
    const m = document.getElementById('online-wait-msg'); if (m) m.textContent = msg;
  },
  hideWait() { const el = document.getElementById('online-wait'); if (el) el.classList.add('hidden'); },
  async createFriend() {
    if (!Online.requireLogin()) return;
    try {
      const res = await Online.rpc('create_friend_invite', { p_tc: Online.tcParam() });
      if (!res || !res.code) { toast(t('errGeneric')); return; }
      const link = location.origin + location.pathname + '?friend=' + res.code;
      Online._friend = { code: res.code, link };
      const box = document.getElementById('friend-link');
      if (box) { box.textContent = link; box.classList.remove('hidden'); }
      Online.showWait(t('waitingFriend'));
      Online.waiting = true; Online.stopWait = false;
      while (!Online.stopWait) {
        const st = await Online.rpc('friend_status', { p_code: res.code });
        if (st && st.status === 'paired' && st.game_id) {
          const full = await Online.rpc('fetch_game', { p_game: st.game_id });
          Online.hideWait(); Online.waiting = false;
          if (full && full.game) return Online.attach(full.game);
          return;
        }
        await sleep(800);
      }
    } catch (e) { toast(t('errGeneric')); }
    finally { Online.waiting = false; Online.hideWait(); }
  },
  copyFriend() {
    const link = Online._friend && Online._friend.link;
    if (!link) { toast(t('friendFirst')); return; }
    App.copyText(link);
  },
  async consumeFriend() {
    const q = new URLSearchParams(location.search).get('friend');
    if (!q) return;
    if (!Online.requireLogin()) { Online._pendingFriend = q; return; }
    try {
      const res = await Online.rpc('join_friend_invite', { p_code: q });
      if (res && res.status === 'paired' && res.game_id) {
        const full = await Online.rpc('fetch_game', { p_game: res.game_id });
        if (full && full.game) Online.attach(full.game);
      } else if (res && res.status === 'waiting') {
        Online._friend = { code: q, link: location.origin + location.pathname + '?friend=' + q };
        Online.showWait(t('waitingFriend'));
        Online.waiting = true; Online.stopWait = false;
        while (!Online.stopWait) {
          const st = await Online.rpc('friend_status', { p_code: q });
          if (st && st.game_id) {
            const full = await Online.rpc('fetch_game', { p_game: st.game_id });
            Online.hideWait(); Online.waiting = false;
            if (full && full.game) Online.attach(full.game);
            return;
          }
          await sleep(800);
        }
      } else toast(t('errInvite'));
    } catch (e) { toast(t('errInvite')); }
  },
  attach(g) {
    Online.stop();
    const P = App.P;
    P.botGen++; Engines.player.cancelAll(); App.clock.stop(); App.cancelReview();
    const game = new GameState();
    for (const u of g.moves || []) { if (!game.move(u)) break; }
    const [base, inc] = [g.tcBase, g.tcInc];
    Object.assign(P, {
      game, viewPly: game.length, mode: 'online', userColor: g.you || 'w',
      tc: [base, inc], started: true, over: false, result: null, premove: null, thinking: false,
      review: null, drawPly: -99, customFen: false, hintArrow: null, autoFlip: false, rated: !!g.rated,
      online: g, onlinePending: false
    });
    P.orientation = P.userColor;
    App.lastEval = null;
    App.show('play');
    $('panel-setup').classList.add('hidden'); $('panel-game').classList.remove('hidden');
    App.closeModal('modal-gameover');
    Online.syncClock(g);
    Online.lastVersion = g.version;
    App.refresh(false);
    Sound.play('start');
    if (g.status === 'finished') Online.finishFrom(g);
    else Online.watch(g.id);
    return true;
  },
  watch(id) {
    Online.stopPoll();
    const tick = () => Online.pulse();
    Online.pollTimer = setInterval(tick, 800);
    if (Online._api && Online._api.listen) Online.unlisten = Online._api.listen(() => Online.pulse());
  },
  stopPoll() { if (Online.pollTimer) { clearInterval(Online.pollTimer); Online.pollTimer = null; } if (Online.unlisten) { Online.unlisten(); Online.unlisten = null; } },
  stop() { Online.stopWait = true; Online.stopPoll(); Online.hideWait(); },
  async pulse() {
    const P = App.P; if (!P || !P.online || P.mode !== 'online') return;
    try {
      const res = await Online.rpc('heartbeat', { p_game: P.online.id });
      if (res && res.game) Online.apply(res.game);
    } catch (_) { }
  },
  apply(g) {
    const P = App.P; if (!P || !P.online || P.online.id !== g.id) return;
    P.online = g;
    const bar = document.getElementById('online-drawbar');
    const mine = Backend.currentUser() && Backend.currentUser().id;
    if (bar) {
      const offer = g.drawOffer && g.status === 'active' && g.drawOffer !== mine;
      bar.classList.toggle('hidden', !offer);
      if (offer) { const m = document.getElementById('online-draw-msg'); if (m) m.textContent = t('drawOfferThem'); }
    }
    if (g.version === Online.lastVersion && g.status === (P.over ? 'finished' : 'active')) { Online.syncClock(g); return; }
    const game = new GameState();
    for (const u of g.moves || []) { if (!game.move(String(u))) break; }
    const was = P.game.length;
    P.game = game; P.viewPly = game.length; P.rated = !!g.rated;
    Online.lastVersion = g.version;
    Online.syncClock(g);
    if (game.length > was && !Online.pending) Sound.forMove(game.plies[game.length - 1], game.plies[game.length - 1].check, g.status === 'finished');
    App.board.clearDrawings(); App.board.setSysArrows([]);
    App.refresh(game.length === was + 1);
    if (g.status === 'finished' && !P.over) Online.finishFrom(g);
    if (g.rematchId && P.over && !Online._joinedRematch) { Online._joinedRematch = g.rematchId; Online.openRematch(g.rematchId); }
  },
  syncClock(g) {
    const ck = App.clock;
    const running = ck.running;
    ck.base = g.tcBase; ck.inc = g.tcInc;
    ck.ms = { w: g.whiteClockMs, b: g.blackClockMs };
    ck.flagged = null;
    if (g.status === 'active' && g.tcBase > 0) {
      const elapsed = Math.max(0, Date.parse(g.serverNow) - Date.parse(g.turnStartedAt));
      const turn = (g.fen || '').split(' ')[1] || 'w';
      ck.running = turn;
      ck.since = performance.now() - elapsed;
      if (!ck.timer) ck.timer = setInterval(() => ck.tick(), 100);
    } else { ck.stop(); ck.ms = { w: g.whiteClockMs, b: g.blackClockMs }; }
    if (!running && ck.running) { /* clock restarted */ }
    App.renderClocks();
  },
  async userMove(mv) {
    const P = App.P;
    if (!P.started || P.over || Online.pending) return false;
    if (P.game.turn !== P.userColor) return false;
    const ply = P.game.move(mv);
    if (!ply) { Sound.play('illegal'); App.refresh(false); return false; }
    Online.pending = true; P.onlinePending = true;
    P.viewPly = P.game.length;
    App.board.clearDrawings(); App.refresh(true); Sound.forMove(ply, ply.check, false);
    try {
      const res = await Online.rpc('play_move', { p_game: P.online.id, p_uci: ply.uci });
      if (!res || !res.ok) {
        P.game.undo(); P.viewPly = P.game.length; App.refresh(false);
        toast(t(res && res.error === 'illegal' ? 'illegalOnline' : res && res.error === 'timeout' ? 'youFlagged' : 'moveRejected'));
        if (res && res.game) Online.apply(res.game);
        return false;
      }
      Online.apply(res.game);
      return true;
    } catch (e) {
      P.game.undo(); P.viewPly = P.game.length; App.refresh(false); toast(t('moveRejected')); return false;
    } finally { Online.pending = false; P.onlinePending = false; }
  },
  async offerDraw() {
    const P = App.P; if (!P.online || P.over) return;
    try {
      const res = await Online.rpc('offer_draw', { p_game: P.online.id });
      if (res && res.game) Online.apply(res.game);
      if (res && res.accepted) toast(t('drawAccepted'));
      else if (res && res.error === 'soon') toast(t('drawTooSoon'));
      else toast(t('drawOfferYou'));
    } catch (_) { toast(t('errGeneric')); }
  },
  async respondDraw(accept) {
    const P = App.P; if (!P.online) return;
    try {
      const res = await Online.rpc('respond_draw', { p_game: P.online.id, p_accept: !!accept });
      if (res && res.game) Online.apply(res.game);
      if (!accept) toast(t('drawDeclinedYou'));
    } catch (_) { }
  },
  resign() {
    const P = App.P; if (!P.started || P.over) return;
    App.confirm(t('resignQ'), t('resignMsg'), t('resign'), t('cancel'), () => Online.resignNow());
  },
  async resignNow() {
    const P = App.P; if (!P || !P.online || P.over) return;
    try {
      const res = await Online.rpc('resign_game', { p_game: P.online.id });
      if (res && res.game) Online.apply(res.game);
    } catch (_) { }
  },
  async finishFrom(g) {
    const P = App.P; if (P.over) return;
    const st = { over: true, winner: g.winner || null, result: g.result, reason: g.reason || 'resign' };
    P.over = true; P.result = st; P.thinking = false; P.premove = null;
    try { App.board.setPremove(null); } catch (_) { }
    App.clock.stop();
    const you = P.userColor;
    const delta = you === 'w' ? g.whiteDelta : g.blackDelta;
    const cat = g.cat;
    if (g.rated && delta != null && Store.data.ratings[cat]) {
      const r = Store.data.ratings[cat];
      const old = r.elo;
      r.elo = Math.max(100, r.elo + delta); r.delta = r.elo - old; r.peak = Math.max(r.peak, r.elo); r.games++;
      if ((you === 'w' && g.winner === 'w') || (you === 'b' && g.winner === 'b')) r.wins++;
      r.history.push(r.elo); if (r.history.length > 60) r.history.shift();
    }
    const oppName = you === 'w' ? g.blackName : g.whiteName;
    const oppRating = you === 'w' ? g.blackRating : g.whiteRating;
    const userRes = st.winner == null ? 'D' : st.winner === you ? 'W' : 'L';
    let pgn = '';
    try {
      pgn = P.game.pgn({ White: g.whiteName || 'White', Black: g.blackName || 'Black', Result: st.result, TimeControl: (g.tcBase || 0) + '+' + (g.tcInc || 0), Event: 'ChessMaster Pro online' }, st.result);
    } catch (_) { }
    const rec = {
      id: g.id, opp: (oppName || t('opponent')) + ' (' + (oppRating || '?') + ')', res: userRes, side: you,
      tc: (g.tcBase % 60 === 0 ? g.tcBase / 60 : g.tcBase + 's') + '+' + g.tcInc,
      cat, delta: delta == null ? null : delta, date: new Date().toISOString().slice(0, 10),
      moves: Math.ceil((g.moves || []).length / 2), pgn, online: true
    };
    Store.data.recent.unshift(rec); if (Store.data.recent.length > 30) Store.data.recent.length = 30;
    Store.save();
    try { const sg = Backend.saveGame(Store.owner, rec); if (sg && sg.catch) sg.catch(() => { }); } catch (_) { }
    const titleKey = st.winner == null ? 'drawn' : st.winner === you ? 'youWon' : 'youLost';
    $('go-ico').textContent = st.winner == null ? '🤝' : (st.winner === you ? '🏆' : '🏳️');
    $('go-title').textContent = t(titleKey);
    $('go-reason').textContent = (st.winner == null ? '' : (st.winner === 'w' ? t('whiteWins') : t('blackWins')) + ' ') + t('r_' + st.reason);
    const eb = $('go-elo'); const show = g.rated && delta != null;
    eb.classList.toggle('hidden', !show);
    if (show) {
      const r = Store.data.ratings[cat];
      eb.innerHTML = `${t(cat)}: ${r.elo - delta} → <span class="${delta >= 0 ? 'dpos' : 'dneg'}">${r.elo} (${delta >= 0 ? '+' : ''}${delta})</span>`;
    }
    App.refresh(false);
    setTimeout(() => { if (P.over && P.result === st) App.openModal('modal-gameover'); }, 400);
  },
  async rematch() {
    const P = App.P; if (!P || !P.online) return Online.findMatch();
    if (!Online.requireLogin()) return;
    try {
      const res = await Online.rpc('request_rematch', { p_game: P.online.id });
      if (res && res.status === 'paired' && res.game_id) {
        const full = await Online.rpc('fetch_game', { p_game: res.game_id });
        if (full && full.game) return Online.attach(full.game);
      }
      toast(t('rematchWaiting'));
      Online._joinedRematch = null;
      Online.watch(P.online.id);
    } catch (_) { toast(t('errGeneric')); }
  },
  async openRematch(id) {
    try {
      const full = await Online.rpc('fetch_game', { p_game: id });
      if (full && full.game) Online.attach(full.game);
    } catch (_) { }
  },
  async onReady() {
    Online.paint();
    if (Online.cloudOn()) {
      Online._api = Online.findApi();
      const pending = Online._pendingFriend || new URLSearchParams(location.search).get('friend');
      if (pending && Backend.currentUser()) { Online._pendingFriend = null; Online.consumeFriend(); return; }
      if (Backend.currentUser() && Online._api) {
        try {
          const res = await Online.rpc('my_active_game', {});
          if (res && res.game && res.game.status === 'active') Online.attach(res.game);
        } catch (_) { }
      }
    }
  }
};

Online.install();
