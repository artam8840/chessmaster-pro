/* ============================ 3b. LOCAL ACCOUNTS (device-only, salted PBKDF2-SHA256 password hashes) ============================ */
/* Pure-JS SHA-256 + PBKDF2-HMAC-SHA256 (bit-identical to WebCrypto). Used when crypto.subtle is missing
   (insecure contexts such as file:// in some WebKit builds, or sandboxed webviews). */
const CryptoJS256 = (() => {
  const K = new Int32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  const IV = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const W = new Int32Array(64);
  function compress(H, M, off) {
    for (let i = 0; i < 16; i++) W[i] = M[off + i];
    for (let i = 16; i < 64; i++) { const a = W[i - 15], b = W[i - 2]; W[i] = (((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3)) + W[i - 16] + (((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10)) + W[i - 7] | 0; }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) {
      const t1 = h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i] + W[i] | 0;
      const t2 = (((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c)) | 0;
      h = g; g = f; f = e; e = d + t1 | 0; d = c; c = b; b = a; a = t1 + t2 | 0;
    }
    H[0] = H[0] + a | 0; H[1] = H[1] + b | 0; H[2] = H[2] + c | 0; H[3] = H[3] + d | 0; H[4] = H[4] + e | 0; H[5] = H[5] + f | 0; H[6] = H[6] + g | 0; H[7] = H[7] + h | 0;
  }
  function sha256(bytes) {
    const l = bytes.length, n = ((l + 9 + 63) >> 6) << 4; const M = new Int32Array(n);
    for (let i = 0; i < l; i++) M[i >> 2] |= bytes[i] << (24 - (i & 3) * 8);
    M[l >> 2] |= 0x80 << (24 - (l & 3) * 8); M[n - 1] = l * 8; M[n - 2] = Math.floor(l / 0x20000000);
    const H = new Int32Array(IV); for (let o = 0; o < n; o += 16) compress(H, M, o);
    const out = new Uint8Array(32); for (let i = 0; i < 32; i++) out[i] = H[i >> 2] >>> (24 - (i & 3) * 8) & 255; return out;
  }
  /** PBKDF2-HMAC-SHA256; yields to the event loop every `yieldEvery` iterations so the UI stays responsive. */
  async function pbkdf2(pw, salt, iter, dkLen = 32, yieldEvery = 5000) {
    let key = pw; if (key.length > 64) key = sha256(key);
    const kp = new Uint8Array(64); kp.set(key);
    const ipad = new Int32Array(16), opad = new Int32Array(16);
    for (let i = 0; i < 16; i++) { const w = (kp[i * 4] << 24) | (kp[i * 4 + 1] << 16) | (kp[i * 4 + 2] << 8) | kp[i * 4 + 3]; ipad[i] = w ^ 0x36363636; opad[i] = w ^ 0x5c5c5c5c; }
    const IS = new Int32Array(IV); compress(IS, ipad, 0); const OS = new Int32Array(IV); compress(OS, opad, 0);
    const hmac = msg => {
      const inner = new Uint8Array(64 + msg.length); for (let i = 0; i < 64; i++) inner[i] = kp[i] ^ 0x36; inner.set(msg, 64);
      const outer = new Uint8Array(96); for (let i = 0; i < 64; i++) outer[i] = kp[i] ^ 0x5c; outer.set(sha256(inner), 64); return sha256(outer);
    };
    const blk = new Int32Array(16); blk[8] = 0x80000000 | 0; blk[15] = 96 * 8;
    const out = new Uint8Array(dkLen), nb = Math.ceil(dkLen / 32), U = new Int32Array(8), T = new Int32Array(8), S = new Int32Array(8);
    for (let b = 1; b <= nb; b++) {
      const msg = new Uint8Array(salt.length + 4); msg.set(salt); msg[salt.length] = b >>> 24; msg[salt.length + 1] = b >>> 16 & 255; msg[salt.length + 2] = b >>> 8 & 255; msg[salt.length + 3] = b & 255;
      const u0 = hmac(msg);
      for (let i = 0; i < 8; i++) { U[i] = (u0[i * 4] << 24) | (u0[i * 4 + 1] << 16) | (u0[i * 4 + 2] << 8) | u0[i * 4 + 3]; T[i] = U[i]; }
      for (let it = 1; it < iter; it++) {
        for (let i = 0; i < 8; i++) blk[i] = U[i]; S.set(IS); compress(S, blk, 0);
        for (let i = 0; i < 8; i++) blk[i] = S[i]; S.set(OS); compress(S, blk, 0);
        for (let i = 0; i < 8; i++) { U[i] = S[i]; T[i] ^= S[i]; }
        if (yieldEvery && it % yieldEvery === 0) await new Promise(r => setTimeout(r, 0));
      }
      for (let i = 0; i < 32 && (b - 1) * 32 + i < dkLen; i++) out[(b - 1) * 32 + i] = T[i >> 2] >>> (24 - (i & 3) * 8) & 255;
    }
    return out;
  }
  return { sha256, pbkdf2 };
})();

const B64 = {
  enc(u8) { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); },
  dec(str) { const s = atob(str); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
};
const utf8 = s => (typeof TextEncoder === 'function' ? new TextEncoder().encode(s) : new Uint8Array(unescape(encodeURIComponent(s)).split('').map(c => c.charCodeAt(0))));

const PasswordHash = {
  ALGO: 'PBKDF2-SHA256',
  /** Set once WebCrypto hung or failed in this page (e.g. opaque-origin previews); later calls go straight to pure JS. */
  subtleBroken: false,
  SUBTLE_TIMEOUT_MS: 2000,
  /** True when hashing will run on WebCrypto right now. */
  get fast() { return this.webCrypto && !this.subtleBroken; },
  get webCrypto() { try { return !!(window.crypto && crypto.subtle && typeof crypto.subtle.importKey === 'function' && window.isSecureContext !== false); } catch (_) { return false; } },
  randomSalt() {
    const u = new Uint8Array(16);
    try { if (window.crypto && crypto.getRandomValues) { crypto.getRandomValues(u); return u; } } catch (_) { }
    // last resort (no crypto at all): mix time sources through SHA-256
    const seed = utf8(`${Date.now()}|${performance.now()}|${Math.random()}|${Math.random()}|${navigator.userAgent}`); return CryptoJS256.sha256(seed).slice(0, 16);
  },
  /** Returns { hash(base64), impl }. Uses WebCrypto when present; falls back to the identical pure-JS implementation. */
  async derive(password, saltB64, iter, forceJs = false) {
    const pw = utf8(String(password).normalize ? String(password).normalize('NFC') : String(password)), salt = B64.dec(saltB64);
    if (!forceJs && this.fast) {
      // time-bounded: a WebCrypto promise that never settles (seen in sandboxed webviews) must not hang sign-up / log-in
      let timer = null;
      try {
        const work = (async () => {
          const k = await crypto.subtle.importKey('raw', pw, { name: 'PBKDF2' }, false, ['deriveBits']);
          return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, k, 256);
        })();
        const limit = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('webcrypto timeout')), this.SUBTLE_TIMEOUT_MS); });
        const bits = await Promise.race([work, limit]);
        return { hash: B64.enc(new Uint8Array(bits)), impl: 'webcrypto' };
      } catch (e) { this.subtleBroken = true; console.info('[accounts] WebCrypto unavailable (' + (e && e.message) + '); using the pure-JS PBKDF2.'); }
      finally { clearTimeout(timer); }
    }
    return { hash: B64.enc(await CryptoJS256.pbkdf2(pw, salt, iter)), impl: 'js' };
  },
  /** New credentials. The pure-JS path uses CFG.PBKDF2_ITER_JS (fewer rounds, stays well under ~1 s on slow phones); the count is stored per user, so verification always uses the right one. */
  async create(password, iter) { if (!this.fast) iter = Math.min(iter, CFG.PBKDF2_ITER_JS); const salt = B64.enc(this.randomSalt()); const r = await this.derive(password, salt, iter); return { algo: this.ALGO, iter, salt, hash: r.hash, impl: r.impl }; },
  async verify(password, cred) {
    if (!cred || cred.algo !== this.ALGO || !cred.salt || !cred.hash) return false;
    const r = await this.derive(password, cred.salt, cred.iter);
    const a = r.hash, b = cred.hash; if (a.length !== b.length) return false;
    let diff = 0; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i); return diff === 0;
  }
};

/**
 * Account registry. `storage` is any getItem/setItem/removeItem object (SafeStorage in the app, an in-memory
 * store in the self-test), so the logic is testable without touching real accounts.
 */
function makeAccounts(storage, opts = {}) {
  const ITER = opts.iter || CFG.PBKDF2_ITER;
  const META_KEY = CFG.ACCOUNTS_KEY;
  const USER_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]{2,19}$/;
  const now = () => new Date().toISOString();
  const api = {
    meta: null, current: null,
    dataKey(id) { return id ? `${CFG.STORE_KEY}:u:${id}` : `${CFG.STORE_KEY}:guest`; },
    loadMeta() {
      let m = null; try { m = JSON.parse(storage.getItem(META_KEY) || 'null'); } catch (_) { m = null; }
      if (!m || typeof m !== 'object' || !Array.isArray(m.users)) m = { v: 1, users: [], lastUser: null, fails: {}, migrated: false };
      if (!m.fails || typeof m.fails !== 'object') m.fails = {};
      this.meta = m; return m;
    },
    saveMeta() { try { storage.setItem(META_KEY, JSON.stringify(this.meta)); } catch (_) { } },
    list() { return this.meta.users.slice().sort((a, b) => (b.lastLogin || '').localeCompare(a.lastLogin || '')); },
    find(username) { const u = String(username || '').trim().toLowerCase(); return this.meta.users.find(x => x.username.toLowerCase() === u) || null; },
    byId(id) { return this.meta.users.find(x => x.id === id) || null; },
    loadData(id) { let d = null; try { d = JSON.parse(storage.getItem(this.dataKey(id)) || 'null'); } catch (_) { d = null; } return Store.normalize(d); },
    saveData(id, data) { try { storage.setItem(this.dataKey(id), JSON.stringify(data)); } catch (_) { } },
    hasProgress(d) { if (!d) return false; const R = d.ratings; return (R.bullet.games + R.blitz.games + R.rapid.games) > 0 || d.puzzle.solved.length > 0 || d.puzzle.attempts > 0 || d.recent.length > 0; },
    guestHasProgress() { return this.hasProgress(this.loadData(null)); },
    /** One-time migration: the pre-accounts single profile becomes the guest profile (offered to the first account at sign-up). */
    boot() {
      this.loadMeta();
      if (!this.meta.migrated) {
        try {
          const guestKey = this.dataKey(null);
          if (!storage.getItem(guestKey)) {
            let legacy = null; try { legacy = JSON.parse(storage.getItem(CFG.STORE_KEY) || 'null'); } catch (_) { legacy = null; }
            if (!legacy) {
              try {
                const old = JSON.parse(storage.getItem(CFG.LEGACY_KEY) || 'null');
                if (old && old.ratings) { legacy = Store.defaults(); legacy.name = old.name || ''; legacy.avatar = old.avatarIdx || 0; for (const k of ['bullet', 'blitz', 'rapid']) if (old.ratings[k] && Number.isFinite(old.ratings[k].elo)) Object.assign(legacy.ratings[k], old.ratings[k]); }
              } catch (_) { legacy = null; }
            }
            if (legacy) { const d = Store.normalize(legacy); if (d.name === 'Player') d.name = ''; this.saveData(null, d); }
          }
        } catch (_) { /* never block boot on migration */ }
        this.meta.migrated = true; this.saveMeta();
      }
      const last = this.meta.lastUser && this.byId(this.meta.lastUser);
      this.current = last || null;
      return this.dataKey(this.current && this.current.id);
    },
    validateUsername(u) {
      u = String(u || '').trim();
      if (u.length < 3 || u.length > 20) return 'errUserLen';
      if (!USER_RE.test(u)) return 'errUserChars';
      if (u.toLowerCase() === 'guest') return 'errUserReserved';
      if (this.find(u)) return 'errUserTaken';
      return null;
    },
    validatePassword(p, confirm) {
      p = String(p || '');
      if (p.length < 6) return 'errPwShort';
      if (p.length > 128) return 'errPwLong';
      if (confirm !== undefined && p !== confirm) return 'errPwMatch';
      return null;
    },
    newId() { const r = PasswordHash.randomSalt(); return 'u' + Date.now().toString(36) + Array.from(r.slice(0, 6), b => b.toString(16).padStart(2, '0')).join(''); },
    /** Create an account. adoptGuest moves the guest profile (incl. pre-accounts progress) into it. */
    async signup({ username, displayName, password, confirm, avatar = 0, remember = true, adoptGuest = false, lang = null }) {
      this.loadMeta();
      const ue = this.validateUsername(username); if (ue) return { ok: false, error: ue, field: 'username' };
      const pe = this.validatePassword(password, confirm); if (pe) return { ok: false, error: pe, field: pe === 'errPwMatch' ? 'confirm' : 'password' };
      const name = String(displayName || '').trim().slice(0, 24) || String(username).trim();
      const cred = await PasswordHash.create(password, ITER);
      this.loadMeta(); if (this.find(username)) return { ok: false, error: 'errUserTaken', field: 'username' };
      const user = { id: this.newId(), username: String(username).trim(), displayName: name, avatar: Math.abs(+avatar || 0), created: now(), lastLogin: now(), cred: { algo: cred.algo, iter: cred.iter, salt: cred.salt, hash: cred.hash } };
      let data;
      if (adoptGuest) { data = this.loadData(null); const guestLang = data.settings.lang; this.saveData(null, Object.assign(Store.defaults(), { settings: Object.assign(Store.defaults().settings, { lang: guestLang }) })); }
      else { data = Store.defaults(); if (lang === 'en' || lang === 'fa') data.settings.lang = lang; }
      data.name = name; data.avatar = user.avatar;
      this.saveData(user.id, data);
      this.meta.users.push(user); this.meta.lastUser = remember ? user.id : null; this.saveMeta();
      this.current = user;
      return { ok: true, user, impl: cred.impl };
    },
    lockState(username) { const f = this.meta.fails[String(username || '').trim().toLowerCase()]; const wait = f && f.until ? Math.ceil((f.until - Date.now()) / 1000) : 0; return wait > 0 ? wait : 0; },
    async login(username, password, remember = true) {
      this.loadMeta();
      const key = String(username || '').trim().toLowerCase();
      const wait = this.lockState(key); if (wait) return { ok: false, error: 'errLocked', wait };
      const user = this.find(username);
      const ok = user ? await PasswordHash.verify(password, user.cred) : (await PasswordHash.derive(password, 'AAAAAAAAAAAAAAAAAAAAAA==', Math.min(ITER, 20000)), false);
      this.loadMeta();
      if (!ok) {
        const f = this.meta.fails[key] || { n: 0, until: 0 }; f.n++;
        if (f.n >= 3) f.until = Date.now() + Math.min(30000, 1000 * Math.pow(2, f.n - 3));
        this.meta.fails[key] = f; this.saveMeta();
        return { ok: false, error: 'errBadLogin', wait: this.lockState(key) };
      }
      delete this.meta.fails[key];
      const u = this.byId(user.id); u.lastLogin = now(); this.meta.lastUser = remember ? u.id : null; this.saveMeta();
      this.current = u; return { ok: true, user: u };
    },
    logout() { this.loadMeta(); this.meta.lastUser = null; this.saveMeta(); this.current = null; },
    updateProfile(id, { displayName, avatar }) {
      this.loadMeta(); const u = this.byId(id); if (!u) return null;
      if (displayName !== undefined) u.displayName = String(displayName).trim().slice(0, 24) || u.username;
      if (avatar !== undefined) u.avatar = Math.abs(+avatar || 0);
      this.saveMeta(); if (this.current && this.current.id === id) this.current = u; return u;
    },
    async changePassword(id, current, next, confirm) {
      this.loadMeta(); const u = this.byId(id); if (!u) return { ok: false, error: 'errNoAccount' };
      if (!(await PasswordHash.verify(current, u.cred))) return { ok: false, error: 'errBadPassword', field: 'current' };
      const pe = this.validatePassword(next, confirm); if (pe) return { ok: false, error: pe, field: pe === 'errPwMatch' ? 'confirm' : 'password' };
      const cred = await PasswordHash.create(next, ITER);
      this.loadMeta(); const u2 = this.byId(id); u2.cred = { algo: cred.algo, iter: cred.iter, salt: cred.salt, hash: cred.hash }; this.saveMeta();
      if (this.current && this.current.id === id) this.current = u2; return { ok: true };
    },
    async deleteAccount(id, password) {
      this.loadMeta(); const u = this.byId(id); if (!u) return { ok: false, error: 'errNoAccount' };
      if (!(await PasswordHash.verify(password, u.cred))) return { ok: false, error: 'errBadPassword' };
      this.loadMeta(); this.meta.users = this.meta.users.filter(x => x.id !== id); if (this.meta.lastUser === id) this.meta.lastUser = null;
      delete this.meta.fails[u.username.toLowerCase()]; this.saveMeta();
      try { storage.removeItem(this.dataKey(id)); } catch (_) { }
      if (this.current && this.current.id === id) this.current = null;
      return { ok: true };
    },
    exportAccount(id, data) {
      const base = { app: 'ChessMaster Pro', format: 'chessmaster-account', version: 1, exported: now() };
      if (!id) return Object.assign(base, { kind: 'guest', data: data || this.loadData(null) });
      const u = this.byId(id); if (!u) return null;
      return Object.assign(base, { kind: 'account', account: { id: u.id, username: u.username, displayName: u.displayName, avatar: u.avatar, created: u.created, cred: Object.assign({}, u.cred) }, data: data || this.loadData(id) });
    },
    /** Parse + sanity-check an export file. Returns { ok, file } or { ok:false, error }. */
    parseExport(text) {
      let f; try { f = typeof text === 'string' ? JSON.parse(text) : text; } catch (_) { return { ok: false, error: 'errImportJson' }; }
      if (!f || f.format !== 'chessmaster-account' || (f.kind !== 'account' && f.kind !== 'guest') || typeof f.data !== 'object') return { ok: false, error: 'errImportFormat' };
      if (f.kind === 'account') { const a = f.account; if (!a || typeof a.username !== 'string' || !USER_RE.test(a.username) || !a.cred || a.cred.algo !== PasswordHash.ALGO || !a.cred.salt || !a.cred.hash || !(a.cred.iter > 0 && a.cred.iter <= 5000000)) return { ok: false, error: 'errImportFormat' }; }
      return { ok: true, file: f };
    },
    /**
     * Import an exported account. The password must match the file (proves ownership). An existing account with the
     * same username is only replaced when it is the same account (same id) and `replace` is true.
     */
    async importAccount(file, password, { replace = false, remember = true } = {}) {
      const a = file.account;
      if (!(await PasswordHash.verify(password, a.cred))) return { ok: false, error: 'errBadPassword' };
      this.loadMeta();
      const existing = this.find(a.username);
      if (existing && existing.id !== a.id) return { ok: false, error: 'errImportTaken' };
      if (existing && !replace) return { ok: false, error: 'needReplace' };
      const id = /^[a-z0-9]{6,40}$/i.test(String(a.id || '')) ? a.id : this.newId();
      const user = { id, username: a.username, displayName: String(a.displayName || a.username).slice(0, 24), avatar: Math.abs(+a.avatar || 0), created: a.created || now(), lastLogin: now(), cred: { algo: a.cred.algo, iter: a.cred.iter, salt: a.cred.salt, hash: a.cred.hash } };
      const data = Store.normalize(JSON.parse(JSON.stringify(file.data))); data.name = user.displayName; data.avatar = user.avatar;
      this.saveData(id, data);
      this.meta.users = this.meta.users.filter(x => x.id !== id); this.meta.users.push(user);
      this.meta.lastUser = remember ? id : null; this.saveMeta();
      this.current = user; return { ok: true, user };
    },
    importGuest(file) { const data = Store.normalize(JSON.parse(JSON.stringify(file.data))); this.saveData(null, data); return { ok: true }; }
  };
  return api;
}
const Accounts = makeAccounts(SafeStorage);
