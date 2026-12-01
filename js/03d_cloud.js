/* ============================ 3d. CLOUD BACKEND (Supabase) + LOCAL FALLBACK ============================
   UI code keeps talking to `Backend`. When config.js has a URL and anon key and the
   project answers in time, this swaps in a Supabase implementation of the same adapter.
   Otherwise the device-local backend stays in place and a banner explains why. */
const CLOUD_SESSION_KEY = 'chessmaster_cloud_session_v1';

function cloudCfg() {
  const c = window.CHESSMASTER_CONFIG || {};
  return { url: String(c.SUPABASE_URL || '').replace(/\/$/, ''), key: String(c.SUPABASE_ANON_KEY || ''), domain: c.EMAIL_DOMAIN || 'users.chessmaster.invalid', realtime: c.REALTIME !== false };
}
function cloudEmail(username) {
  return 'cm.' + String(username || '').trim().toLowerCase() + '@' + cloudCfg().domain;
}
/** Login token. Memory is the source of truth so a blocked localStorage/sessionStorage cannot drop the cloud session. */
let memoryCloudSession = null;
function readStore(getStore) {
  try {
    const s = getStore(); if (!s) return null;
    const raw = s.getItem(CLOUD_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) { return null; }
}
function writeStore(getStore, value) {
  try {
    const s = getStore(); if (!s) return;
    if (!value) s.removeItem(CLOUD_SESSION_KEY);
    else s.setItem(CLOUD_SESSION_KEY, JSON.stringify(value));
  } catch (_) { }
}
function readCloudSession() {
  if (memoryCloudSession && memoryCloudSession.access_token) return memoryCloudSession;
  const saved = readStore(() => window.localStorage) || readStore(() => window.sessionStorage);
  if (saved && saved.access_token) memoryCloudSession = saved;
  return memoryCloudSession;
}
function writeCloudSession(s) {
  memoryCloudSession = s && s.access_token ? s : null;
  writeStore(() => window.localStorage, memoryCloudSession);
  writeStore(() => window.sessionStorage, memoryCloudSession);
}

function makeCloudApi(cfg) {
  let session = readCloudSession();
  let probeGen = 0;
  const timeoutMs = 15000;
  const probeMs = 6000;
  /** User session JWT only. The publishable key stays in `apikey` and is never a Bearer token. */
  function userAuthHeader() {
    const tok = session && session.access_token;
    if (!tok || tok === cfg.key || /^sb_(publishable|secret)_/.test(tok)) return {};
    return { Authorization: 'Bearer ' + tok };
  }
  async function req(path, { method = 'GET', body, auth = true, timeout = timeoutMs } = {}) {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, timeout);
    let res;
    try {
      res = await fetch(cfg.url + path, {
        method,
        headers: Object.assign({
          apikey: cfg.key,
          Accept: 'application/json',
          'Content-Type': 'application/json'
        }, auth ? userAuthHeader() : {}),
        body: body == null ? undefined : JSON.stringify(body),
        signal: ctrl ? ctrl.signal : undefined
      });
    } catch (e) {
      const err = new Error(e && e.name === 'AbortError' ? 'timeout' : 'network');
      err.cloudType = e && e.name === 'AbortError' ? 'timeout' : 'network';
      err.errName = (e && e.name) || 'TypeError';
      err.errMessage = (e && e.message) || '';
      err.unreachable = true;
      try { if (typeof window.__cmCloudBlip === 'function') window.__cmCloudBlip(err); } catch (_) { }
      throw err;
    } finally { clearTimeout(timer); }
    const text = await res.text();
    let json = null; try { json = text ? JSON.parse(text) : null; } catch (_) { json = { message: text }; }
    if (!res.ok) {
      const msg = (json && (json.msg || json.message || json.error_description || json.error)) || ('HTTP ' + res.status);
      const err = new Error(String(msg)); err.status = res.status; err.body = json;
      if (res.status >= 500 || res.status === 0) err.unreachable = true;
      throw err;
    }
    return json;
  }
  function storeAuth(json) {
    if (!json || !json.access_token) return null;
    session = { access_token: json.access_token, refresh_token: json.refresh_token, user: json.user || null };
    writeCloudSession(session);
    return session;
  }
  return {
    get session() { return session; },
    clear() { session = null; writeCloudSession(null); },
    bumpProbes() { probeGen++; },
    /** GET /auth/v1/health with only the apikey header (no Content-Type) so the browser
        does not add a JSON preflight on top of the custom-header check. 6s, one retry. */
    async probeOnce() {
      const gen = ++probeGen;
      const mine = gen;
      const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = setTimeout(() => { if (ctrl && mine === probeGen) ctrl.abort(); }, probeMs);
      try {
        // Only `apikey`. A Content-Type on this GET would add a second preflight.
        const res = await fetch(cfg.url + '/auth/v1/health', { method: 'GET', headers: { apikey: cfg.key }, signal: ctrl ? ctrl.signal : undefined });
        const ms = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
        if (!res.ok) { const err = new Error('HTTP ' + res.status); err.cloudType = 'http'; err.status = res.status; err.ms = ms; throw err; }
        return { ok: true, ms };
      } catch (e) {
        if (e && e.cloudType === 'hidden') throw e;
        if (e && e.cloudType) throw e;
        const ms = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
        if (mine !== probeGen || (typeof document !== 'undefined' && document.hidden)) {
          const hidden = new Error('hidden'); hidden.cloudType = 'hidden'; hidden.ms = ms; throw hidden;
        }
        const abort = e && (e.name === 'AbortError' || e.name === 'TimeoutError');
        const err = new Error(abort ? 'timeout' : ((e && e.message) || 'network'));
        err.cloudType = abort ? 'timeout' : 'network';
        err.errName = (e && e.name) || 'TypeError';
        err.errMessage = (e && e.message) || String(e || 'network');
        err.status = 0; err.ms = ms; err.unreachable = true;
        throw err;
      } finally { clearTimeout(timer); }
    },
    async signUp(email, password, data) {
      const json = await req('/auth/v1/signup', { method: 'POST', auth: false, body: { email, password, data } });
      if (!json || !json.access_token) {
        const err = new Error('errConfirmEmail'); err.status = 400; throw err;
      }
      return storeAuth(json);
    },
    async signIn(email, password) {
      const json = await req('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email, password } });
      return storeAuth(json);
    },
    async refresh() {
      if (!session || !session.refresh_token) return null;
      const json = await req('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: session.refresh_token } });
      return storeAuth(json);
    },
    async user() { return req('/auth/v1/user'); },
    async signOut() { try { await req('/auth/v1/logout', { method: 'POST', body: {} }); } catch (_) { } this.clear(); },
    async updatePassword(password) { return req('/auth/v1/user', { method: 'PUT', body: { password } }); },
    async rpc(name, args) { return req('/rest/v1/rpc/' + name, { method: 'POST', body: args || {} }); },
    async rest(method, path, body, prefer) {
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, timeoutMs);
      let res;
      try {
        res = await fetch(cfg.url + '/rest/v1/' + path, {
          method,
          headers: Object.assign({
            apikey: cfg.key,
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Prefer: prefer || 'return=representation'
          }, userAuthHeader()),
          body: body == null ? undefined : JSON.stringify(body),
          signal: ctrl ? ctrl.signal : undefined
        });
      } catch (e) { const err = new Error('unreachable'); err.unreachable = true; throw err; }
      finally { clearTimeout(timer); }
      const text = await res.text();
      let json = null; try { json = text ? JSON.parse(text) : null; } catch (_) { json = null; }
      if (!res.ok) {
        const msg = (json && (json.message || json.msg || json.error)) || ('HTTP ' + res.status);
        const err = new Error(String(msg)); err.status = res.status; err.code = json && (json.code || ''); throw err;
      }
      return json;
    },
    listen(onPing) {
      if (!cfg.realtime || typeof WebSocket !== 'function') return () => { };
      let ws, hb;
      try { ws = new WebSocket(cfg.url.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(cfg.key) + '&vsn=1.0.0'); }
      catch (_) { return () => { }; }
      ws.onopen = () => {
        try {
          ws.send(JSON.stringify({
            topic: 'realtime:cm-online',
            event: 'phx_join',
            payload: {
              config: { broadcast: { self: true }, postgres_changes: [{ event: '*', schema: 'public', table: 'online_games' }] },
              access_token: session && session.access_token
            },
            ref: '1'
          }));
        } catch (_) { }
      };
      ws.onmessage = () => { try { onPing(); } catch (_) { } };
      ws.onerror = () => { };
      hb = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(Date.now()) })); } catch (_) { } }, 25000);
      return () => { clearInterval(hb); try { ws.close(); } catch (_) { } };
    }
  };
}

function cloudErrorCode(err) {
  const m = String(err && (err.message || err) || '');
  for (const code of ['errUserTaken', 'errUserReserved', 'errUserChars', 'errUserLen', 'errBadLogin', 'errBadPassword', 'errConfirmEmail', 'errNoAccount']) {
    if (m.indexOf(code) >= 0) return code;
  }
  if (/already registered|duplicate key|unique/i.test(m)) return 'errUserTaken';
  if (/invalid login|invalid_grant|Invalid login/i.test(m)) return 'errBadLogin';
  return 'errGeneric';
}

function profileToUser(row) {
  if (!row) return null;
  return { id: row.id, username: row.username, displayName: row.display_name || row.username, avatar: row.avatar || 0, created: row.created_at ? Date.parse(row.created_at) || row.created_at : Date.now() };
}

function makeCloudBackend(local, cfg) {
  const api = makeCloudApi(cfg);
  let user = null;
  function setUserFromSession() {
    const u = api.session && api.session.user;
    const meta = (u && (u.user_metadata || u.raw_user_meta_data)) || {};
    if (!u) { user = null; return null; }
    user = { id: u.id, username: meta.username || (u.email || '').split('@')[0], displayName: meta.display_name || meta.username || 'Player', avatar: +(meta.avatar || 0), created: u.created_at ? Date.parse(u.created_at) : Date.now() };
    return user;
  }
  async function loadProfile() {
    if (!user) return null;
    const rows = await api.rest('GET', 'profiles?id=eq.' + user.id + '&select=*');
    const row = Array.isArray(rows) ? rows[0] : rows;
    if (row) user = profileToUser(row);
    return row;
  }
  return assertBackend({
    kind: 'supabase',
    capabilities: { cloud: true, multiDevice: true, realtime: true, exportImport: true, deviceAccountList: false, persistent: true },
    api,
    /** Signed-in user from the saved session, with no network call. A slow health check must not drop this. */
    restoreCached() {
      if (!api.session || !api.session.access_token) return null;
      if (!user) setUserFromSession();
      return publicUser(user);
    },
    async init() {
      if (!api.session || !api.session.access_token) { user = null; return null; }
      try {
        if (api.session.refresh_token) { try { await api.refresh(); } catch (e) { if (e.unreachable || e.cloudType) throw e; } }
        const u = await api.user();
        if (api.session) api.session.user = u;
        setUserFromSession();
        const row = await loadProfile();
        if (row) user = profileToUser(row);
        return publicUser(user);
      } catch (e) {
        if (e.unreachable || e.cloudType) throw e;
        api.clear(); user = null; return null;
      }
    },
    currentUser() { return publicUser(user); },
    async listAccounts() { return user ? [publicUser(user)] : []; },
    async signUp(args) {
      const username = String(args.username || '').trim();
      const ve = this.validateUsername(username) || this.validatePassword(args.password, args.confirm);
      if (ve) return { ok: false, error: ve, field: ve.indexOf('Pw') >= 0 || ve === 'errPwMatch' ? 'password' : 'username' };
      let taken = false;
      try { taken = !(await api.rpc('username_available', { p_name: username })); } catch (e) { if (e.unreachable) throw e; }
      if (taken) return { ok: false, error: 'errUserTaken', field: 'username' };
      const display = String(args.displayName || '').trim().slice(0, 24) || username;
      try {
        await api.signUp(cloudEmail(username), args.password, { username, display_name: display, avatar: args.avatar || 0, lang: args.lang || 'fa' });
      } catch (e) {
        if (e.unreachable) throw e;
        return { ok: false, error: cloudErrorCode(e), field: 'username' };
      }
      setUserFromSession();
      let row = null; try { row = await loadProfile(); } catch (_) { }
      if (row) user = profileToUser(row);
      if (args.adoptGuest) {
        try {
          const guest = await local.getUserData(null);
          guest.name = display; guest.avatar = user ? user.avatar : (args.avatar || 0);
          await api.rest('PATCH', 'profiles?id=eq.' + user.id, { data: guest, display_name: display, avatar: guest.avatar });
          await local.saveUserData(null, Object.assign(Store.defaults(), { settings: Store.defaults().settings }));
        } catch (_) { }
      }
      return { ok: true, user: publicUser(user) };
    },
    async logIn(username, password) {
      const ve = this.validateUsername(username);
      if (ve === 'errUserLen' || ve === 'errUserChars') return { ok: false, error: 'errBadLogin' };
      try { await api.signIn(cloudEmail(username), password); }
      catch (e) { if (e.unreachable) throw e; return { ok: false, error: 'errBadLogin' }; }
      setUserFromSession();
      try { const row = await loadProfile(); if (row) user = profileToUser(row); } catch (_) { }
      return { ok: true, user: publicUser(user) };
    },
    async logOut() { user = null; await api.signOut(); return { ok: true }; },
    async getUserData(userId) {
      if (!userId) return local.getUserData(null);
      const row = await loadProfile();
      const data = row && row.data && typeof row.data === 'object' ? row.data : {};
      if (row) { data.name = row.display_name; data.avatar = row.avatar; }
      return data;
    },
    async saveUserData(userId, data) {
      if (!userId) return local.saveUserData(null, data);
      if (!user || user.id !== userId) return { ok: false };
      await api.rest('PATCH', 'profiles?id=eq.' + userId, { data, display_name: data.name || user.displayName, avatar: data.avatar || 0 });
      return { ok: true };
    },
    async listGames(userId, opts) {
      if (!userId) return local.listGames(null, opts);
      const limit = (opts && opts.limit) || 30;
      const rows = await api.rest('GET', 'saved_games?user_id=eq.' + userId + '&select=record,created_at&order=created_at.desc&limit=' + limit);
      return (rows || []).map(r => r.record).filter(Boolean);
    },
    async saveGame(userId, record) {
      if (!userId) return local.saveGame(null, record);
      const rec = Object.assign({}, record);
      if (!rec.id) rec.id = 'g' + Date.now().toString(36);
      await api.rest('POST', 'saved_games?on_conflict=user_id,id', { user_id: userId, id: rec.id, record: rec }, 'resolution=merge-duplicates,return=representation');
      return { ok: true, id: rec.id };
    },
    async updateProfile(userId, patch) {
      if (!user) return null;
      const body = {};
      if (patch.displayName != null) { body.display_name = String(patch.displayName).trim().slice(0, 24) || user.username; user.displayName = body.display_name; }
      if (patch.avatar != null) { body.avatar = Math.abs(+patch.avatar || 0); user.avatar = body.avatar; }
      const row = await loadProfile();
      const data = Object.assign({}, (row && row.data) || {});
      if (body.display_name) data.name = body.display_name;
      if (body.avatar != null) data.avatar = body.avatar;
      body.data = data;
      await api.rest('PATCH', 'profiles?id=eq.' + user.id, body);
      return publicUser(user);
    },
    async changePassword(userId, current, next, confirm) {
      const pe = this.validatePassword(next, confirm);
      if (pe) return { ok: false, error: pe, field: pe === 'errPwMatch' ? 'confirm' : 'password' };
      try { await api.signIn(cloudEmail(user.username), current); }
      catch (e) { return { ok: false, error: 'errBadPassword', field: 'current' }; }
      try { await api.updatePassword(next); } catch (e) { return { ok: false, error: 'errGeneric' }; }
      return { ok: true };
    },
    async deleteAccount(userId, password) {
      try { await api.signIn(cloudEmail(user.username), password); }
      catch (e) { return { ok: false, error: 'errBadPassword' }; }
      try { await api.rpc('delete_own_account', {}); } catch (e) { return { ok: false, error: 'errGeneric' }; }
      user = null; api.clear();
      return { ok: true };
    },
    async exportAccount(userId, data) {
      if (!userId) return local.exportAccount(null, data);
      const row = await loadProfile();
      return { app: 'ChessMaster Pro', format: 'chessmaster-account', version: 1, kind: 'cloud', exported: Date.now(), account: { username: user.username, displayName: user.displayName, avatar: user.avatar }, data: data || (row && row.data) || {} };
    },
    parseExport(text) {
      const localParse = local.parseExport(text);
      if (localParse.ok) return localParse;
      let f; try { f = typeof text === 'string' ? JSON.parse(text) : text; } catch (_) { return { ok: false, error: 'errImportJson' }; }
      if (f && f.format === 'chessmaster-account' && f.kind === 'cloud' && f.data && typeof f.data === 'object') return { ok: true, file: f };
      return localParse;
    },
    async importAccount(file, password) {
      if (!user) return { ok: false, error: 'errNoAccount' };
      if (file.kind === 'account') {
        if (!(await PasswordHash.verify(password, file.account.cred))) return { ok: false, error: 'errBadPassword' };
      } else if (file.kind === 'cloud') {
        try { await api.signIn(cloudEmail(user.username), password); }
        catch (e) { return { ok: false, error: 'errBadPassword' }; }
      } else return { ok: false, error: 'errImportFormat' };
      const data = Store.normalize(JSON.parse(JSON.stringify(file.data)));
      data.name = user.displayName; data.avatar = user.avatar;
      await api.rest('PATCH', 'profiles?id=eq.' + user.id, { data });
      return { ok: true, user: publicUser(user) };
    },
    async importGuest(file) { return local.importGuest(file); },
    async guestHasProgress() { return local.guestHasProgress(); },
    validateUsername(u) {
      try { Accounts.loadMeta(); } catch (_) { }
      const code = Accounts.validateUsername(u);
      return code === 'errUserTaken' ? null : code;
    },
    validatePassword(p, c) { return Accounts.validatePassword(p, c); },
    onSessionLost(cb) {
      window.addEventListener('storage', e => { if (e.key === CLOUD_SESSION_KEY && !e.newValue && user) { user = null; cb(); } });
    }
  });
}

function cloudCode(e) {
  if (!e) return 'probe-ok';
  if (e.cloudType === 'timeout') return 'probe-timeout';
  if (e.cloudType === 'http') return 'probe-http-' + (e.status || '?');
  return 'probe-' + (e.errName || 'TypeError');
}
function paintCloudBanner() {
  const b = document.getElementById('cloud-banner');
  if (!b) return;
  const kind = window.__cmCloudBanner;
  const text = document.getElementById('cloud-banner-text');
  const diag = document.getElementById('cloud-banner-diag');
  const btn = document.getElementById('cloud-retry');
  const d = window.__cmCloudDiag || {};
  b.classList.toggle('hidden', !kind);
  b.classList.toggle('reconnecting', kind === 'reconnecting');
  const key = !kind ? null : kind === 'unconfigured' ? 'cloudOff' : kind === 'reconnecting' ? 'cloudReconnecting' : kind === 'timeout' ? 'cloudTimeout' : kind === 'network' ? 'cloudNetwork' : kind === 'http' ? 'cloudHttp' : kind === 'cloudKeepLocal' ? 'cloudKeepLocal' : 'cloudDown';
  const shown = (kind && d.code === 'probe-ok' && window.__cmCloudFailure) ? window.__cmCloudFailure : d;
  const line = (kind && shown.code === 'probe-ok') ? '' : [shown.code, shown.detail, shown.ms != null ? shown.ms + ' ms' : ''].filter(Boolean).join(' · ');
  if (!kind) {
    if (text) text.textContent = '';
    if (diag) diag.textContent = '';
    if (btn) btn.classList.add('hidden');
  } else {
    if (text) text.textContent = t(key, { status: d.status || '?' });
    if (diag) diag.textContent = line;
    if (btn) { btn.textContent = t('cloudRetry'); btn.classList.toggle('hidden', kind === 'unconfigured' || kind === 'cloudKeepLocal'); }
  }
  document.querySelectorAll('.cloud-modal-box').forEach(box => {
    box.classList.toggle('hidden', !kind);
    if (!kind) return;
    const mt = box.querySelector('.cloud-modal-text');
    const md = box.querySelector('.cloud-diag');
    const mb = box.querySelector('.cloud-retry-btn');
    if (mt) mt.textContent = t(key, { status: d.status || '?' });
    if (md) md.textContent = line;
    if (mb) { mb.textContent = t('cloudRetry'); mb.classList.toggle('hidden', kind === 'unconfigured' || kind === 'cloudKeepLocal'); }
  });
  const cloudOn = typeof Backend !== 'undefined' && Backend.capabilities && Backend.capabilities.cloud;
  document.querySelectorAll('[data-i18n="deviceOnly"]').forEach(el => { el.textContent = t(cloudOn ? 'cloudAccounts' : 'deviceOnly'); });
  const title = document.getElementById('au-title');
  const signupOn = document.getElementById('au-signup') && !document.getElementById('au-signup').classList.contains('hidden');
  const loginOn = document.getElementById('au-login') && !document.getElementById('au-login').classList.contains('hidden');
  if (title && cloudOn && signupOn) title.textContent = t('signUpTitleCloud');
  else if (title && cloudOn && loginOn) title.textContent = t('logInTitleCloud');
  if (cloudOn && typeof App !== 'undefined' && App.renderAccountUI && typeof Store !== 'undefined' && Store.data) { try { App.renderAccountUI(); } catch (_) { } }
  try { applyStorageWarning(); } catch (_) { }
}
window.__cmPaintCloudBanner = paintCloudBanner;

function installBackendRouter() {
  let active = Backend;
  const state = { kind: active.kind || 'local', api: null, cloud: null, cloudReady: false, probing: false, timer: null, step: 0 };
  const forward = (name) => function () { return active[name].apply(active, arguments); };
  function note(e, okMs) {
    if (e && e.cloudType === 'hidden') return;
    if (!e) {
      window.__cmCloudLastOk = { code: 'probe-ok', ms: okMs, type: 'ok', at: Date.now() };
      console.info('[cloud] probe-ok ' + (okMs != null ? okMs + 'ms' : ''));
      return;
    }
    const diag = {
      ms: e.ms,
      type: e.cloudType || 'network',
      status: e.status || 0,
      detail: (e.errName ? e.errName + ': ' : '') + (e.errMessage || e.message || ''),
      code: cloudCode(e),
      at: Date.now()
    };
    window.__cmCloudDiag = diag;
    window.__cmCloudFailure = diag;
    console.info('[cloud] ' + diag.code + (diag.detail ? ' ' + diag.detail : '') + ' ' + (diag.ms != null ? diag.ms + 'ms' : ''));
    const signedIn = state.kind === 'supabase' && active.currentUser();
    window.__cmCloudBanner = signedIn ? 'reconnecting' : (e.cloudType || 'network');
    paintCloudBanner();
    if (signedIn) showSignedIn();
  }
  function gameBusy() {
    try { const P = (typeof App !== 'undefined') && App.P; return !!(P && P.started && !P.over); } catch (_) { return false; }
  }
  async function resyncOnline() {
    try {
      if (typeof Backend === 'undefined' || !Backend.currentUser()) return;
      if (typeof Online === 'undefined' || !Online.cloudOn || !Online.cloudOn()) return;
      Online._api = Online.findApi();
      const P = (typeof App !== 'undefined') && App.P;
      if (P && P.mode === 'online' && P.online && P.online.id) {
        const full = await Online.rpc('fetch_game', { p_game: P.online.id });
        if (full && full.game) Online.attach(full.game);
        return;
      }
      const res = await Online.rpc('my_active_game', {});
      if (res && res.game && res.game.status === 'active' && !(P && P.started && !P.over)) Online.attach(res.game);
    } catch (_) { }
  }
  function showSignedIn() {
    try { if (typeof App !== 'undefined' && App.renderAccountUI) App.renderAccountUI(); } catch (_) { }
    try { if (typeof App !== 'undefined' && App.view === 'home' && App.renderHome) App.renderHome(); } catch (_) { }
  }
  async function adopt(cloud, background) {
    let cloudUser = null;
    const pending = cloud.init().then(u => ({ u })).catch(e => ({ e }));
    try {
      // Boot already spent up to 6s on the probe. Do not also wait out a 15s session refresh
      // or the boot step falls through to a memory-only guest.
      const raced = background ? await pending : await Promise.race([pending, new Promise(res => setTimeout(() => res({ slow: true }), 1500))]);
      if (raced.slow) {
        pending.then(done => {
          if (done.e || !done.u || !window.ChessMasterReady) return;
          if (gameBusy()) { resyncOnline(); return; }
          if (typeof App !== 'undefined' && App.applyAccount) App.applyAccount('home');
        }).catch(() => { });
      } else if (raced.e && (raced.e.cloudType || raced.e.unreachable)) throw raced.e;
      else cloudUser = raced.u || null;
    } catch (e) { if (e && (e.cloudType || e.unreachable)) throw e; cloudUser = null; }
    state.api = cloud.api; state.cloud = cloud; state.cloudReady = true; window.__cmCloudApi = cloud.api;
    if (state.timer) { clearTimeout(state.timer); state.timer = null; }
    const deviceUser = state.kind === 'local' ? active.currentUser() : null;
    if (background && deviceUser) {
      window.__cmCloudBanner = 'cloudKeepLocal';
      console.info('[cloud] reachable; keeping on-device account @' + deviceUser.username);
      paintCloudBanner();
      return cloudUser;
    }
    active = cloud; state.kind = 'supabase'; window.__cmCloudBanner = null; paintCloudBanner();
    if (background && cloudUser && window.ChessMasterReady && typeof App !== 'undefined') {
      if (gameBusy()) await resyncOnline();
      else {
        try { await App.applyAccount('home'); } catch (_) { showSignedIn(); }
      }
    } else if (cloudUser) showSignedIn();
    if (gameBusy()) await resyncOnline();
    return cloudUser;
  }
  function schedule(delay) { if (state.timer) clearTimeout(state.timer); state.timer = setTimeout(() => { state.timer = null; cycle(); }, delay); }
  function nextDelay() { const gaps = [5000, 15000, 30000]; const d = state.step < gaps.length ? gaps[state.step] : 60000; state.step++; return d; }
  async function cycle() {
    if (state.probing || !state.cloud) return;
    if (state.kind === 'supabase' && !window.__cmCloudBanner && !state.needRefresh) return;
    state.probing = true;
    state.needRefresh = false;
    try {
      const r = await state.cloud.api.probeOnce();
      note(null, r.ms);
      if (state.kind === 'supabase') {
        try { await state.cloud.init(); } catch (err) { if (!(err && (err.unreachable || err.cloudType))) state.cloud.restoreCached(); }
        window.__cmCloudBanner = null;
        paintCloudBanner();
        showSignedIn();
        await resyncOnline();
      } else await adopt(state.cloud, true);
    } catch (e) {
      note(e);
      if (!(e && e.cloudType === 'hidden')) schedule(nextDelay());
    } finally { state.probing = false; }
  }
  window.__cmCloudRetry = () => { state.step = 0; state.needRefresh = true; if (state.timer) { clearTimeout(state.timer); state.timer = null; } cycle(); };
  window.__cmCloudBlip = (e) => {
    if (state.kind !== 'supabase' || !(e && (e.unreachable || e.cloudType))) return;
    if (typeof document !== 'undefined' && document.hidden) { state.paused = true; return; }
    note(e);
    schedule(800);
  };
  function onHidden() {
    state.hidden = true;
    state.paused = true;
    if (state.timer) { clearTimeout(state.timer); state.timer = null; }
    if (state.cloud && state.cloud.api && state.cloud.api.bumpProbes) state.cloud.api.bumpProbes();
  }
  function onVisible() {
    state.hidden = false;
    const paused = state.paused;
    state.paused = false;
    state.step = 0;
    if (paused || window.__cmCloudBanner) { state.needRefresh = true; cycle(); }
    else if (state.kind === 'supabase' && state.cloud && active.currentUser()) {
      state.cloud.init().then(() => { showSignedIn(); return resyncOnline(); }).catch(() => { state.needRefresh = true; cycle(); });
    }
  }
  window.__cmCloudOnHidden = onHidden;
  window.__cmCloudOnVisible = onVisible;
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => { if (document.hidden) onHidden(); else onVisible(); });
    window.addEventListener('pagehide', onHidden);
    window.addEventListener('pageshow', onVisible);
  }
  const router = assertBackend({
    get kind() { return state.kind; },
    get api() { return state.api || (active && active.api) || null; },
    get capabilities() { return active.capabilities; },
    async init() {
      const cfg = cloudCfg();
      if (!cfg.url || !cfg.key) { window.__cmCloudBanner = 'unconfigured'; state.kind = 'local'; paintCloudBanner(); return active.init(); }
      const localUser = await active.init();
      const cloud = makeCloudBackend(active, cfg);
      state.cloud = cloud; state.api = cloud.api;
      const cached = cloud.restoreCached();
      if (cached) {
        active = cloud; state.kind = 'supabase'; state.cloudReady = true; window.__cmCloudApi = cloud.api;
        window.__cmCloudBanner = null; paintCloudBanner();
        state.needRefresh = true;
        cycle();
        return cached;
      }
      try {
        const r = await cloud.api.probeOnce();
        note(null, r.ms);
        await adopt(cloud, false);
        return active.currentUser();
      } catch (e) {
        note(e);
        cycle();
        return localUser;
      }
    },
    currentUser: forward('currentUser'),
    listAccounts: forward('listAccounts'),
    signUp: forward('signUp'),
    logIn: forward('logIn'),
    async logOut() {
      const r = await active.logOut();
      if (state.cloudReady && state.kind === 'local' && state.cloud) {
        active = state.cloud; state.kind = 'supabase'; window.__cmCloudBanner = null; window.__cmCloudApi = state.cloud.api; paintCloudBanner();
      }
      return r;
    },
    getUserData: forward('getUserData'),
    saveUserData: forward('saveUserData'),
    listGames: forward('listGames'),
    saveGame: forward('saveGame'),
    updateProfile: forward('updateProfile'),
    changePassword: forward('changePassword'),
    deleteAccount: forward('deleteAccount'),
    exportAccount: forward('exportAccount'),
    parseExport: forward('parseExport'),
    importAccount: forward('importAccount'),
    importGuest: forward('importGuest'),
    guestHasProgress: forward('guestHasProgress'),
    validateUsername: forward('validateUsername'),
    validatePassword: forward('validatePassword'),
    onSessionLost(cb) { if (active.onSessionLost) active.onSessionLost(cb); }
  });
  Backend = router;
  return router;
}
installBackendRouter();
