/* ============================ 3. STORAGE / PROFILE / ELO ============================ */
/** localStorage that never throws. A failure here must not stop the cloud backend.
    Quota, a SecurityError, and a missing object are different: the UI names which one happened.
    A memory-only boot fallback is not "storage blocked". */
function classifyStorage(getStore) {
  let store;
  try { store = getStore(); } catch (e) {
    return { ok: false, reason: 'access', name: (e && e.name) || 'Error', message: (e && e.message) || String(e), store: null };
  }
  if (!store || typeof store.getItem !== 'function' || typeof store.setItem !== 'function') {
    return { ok: false, reason: 'missing', name: 'TypeError', message: 'no storage', store: null };
  }
  const key = 'cm.storage.probe';
  let prev = null;
  try { prev = store.getItem(key); }
  catch (e) { return { ok: false, reason: 'access', name: (e && e.name) || 'Error', message: (e && e.message) || 'getItem', store: null }; }
  try {
    store.setItem(key, '1');
    const got = store.getItem(key);
    try { if (prev == null) store.removeItem(key); else store.setItem(key, prev); } catch (_) { }
    if (got !== '1') return { ok: false, reason: 'readback', name: 'Error', message: 'setItem did not round-trip', store: null };
    return { ok: true, reason: 'ok', name: '', message: '', store };
  } catch (e) {
    const name = (e && e.name) || 'Error';
    const message = (e && e.message) || String(e);
    try { if (prev == null) store.removeItem(key); else store.setItem(key, prev); } catch (_) { }
    if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || /quota/i.test(name + ' ' + message)) {
      return { ok: false, reason: 'quota', name, message, store };
    }
    if (name === 'SecurityError') return { ok: false, reason: 'blocked', name, message, store: null };
    return { ok: false, reason: 'error', name, message, store: null };
  }
}
function applyStorageWarning() {
  const st = window.__cmStorageStatus || { ok: true, reason: 'ok', name: '', message: '' };
  const cloud = typeof Backend !== 'undefined' && Backend.capabilities && Backend.capabilities.cloud;
  const key = st.ok ? null : st.reason === 'quota' ? 'storageQuota' : (st.reason === 'blocked' || st.reason === 'access' || st.reason === 'missing') ? 'storageWarn' : 'storageError';
  const diag = st.ok ? '' : ['storage-' + st.reason, st.name, st.message].filter(Boolean).join(' · ');
  for (const id of ['au-warn', 'ac-warn', 'pf-warn']) {
    const el = document.getElementById(id); if (!el) continue;
    el.classList.toggle('hidden', !key || !!cloud);
    const span = el.querySelector('[data-i18n]'); if (span && key) span.textContent = t(key, { name: st.name || st.reason });
    let line = el.querySelector('.cloud-diag');
    if (!line) { line = document.createElement('div'); line.className = 'cloud-diag'; el.appendChild(line); }
    line.textContent = (!key || cloud) ? '' : diag;
  }
  for (const id of ['au-cloud-store', 'ac-cloud-store', 'pf-cloud-store']) {
    const el = document.getElementById(id); if (!el) continue;
    el.classList.toggle('hidden', !(cloud && key));
    let line = el.querySelector('.cloud-diag');
    if (!line) { line = document.createElement('div'); line.className = 'cloud-diag'; el.appendChild(line); }
    line.textContent = (cloud && key) ? diag : '';
  }
}
const SafeStorage = (() => {
  const mem = new Map();
  const found = classifyStorage(() => window.localStorage);
  try { window.__cmStorageStatus = { ok: found.ok, reason: found.reason, name: found.name, message: found.message }; } catch (_) { }
  const ls = found.ok ? found.store : (found.reason === 'quota' ? found.store : null);
  return {
    get persistent() { return !!found.ok; },
    getItem(k) { if (ls) { try { return ls.getItem(k); } catch (_) { } } return mem.has(k) ? mem.get(k) : null; },
    setItem(k, v) { mem.set(k, String(v)); if (ls) { try { ls.setItem(k, String(v)); } catch (_) { } } },
    removeItem(k) { mem.delete(k); if (ls) { try { ls.removeItem(k); } catch (_) { } } }
  };
})();
/** A plain in-memory storage (same API as SafeStorage); used when real storage hangs or is unusable at boot. */
const makeMemoryStorage = () => { const m = new Map(); return { persistent: false, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } }; };
/** In-memory copy of the active user's (or guest's) data; persisted through the `Backend` adapter. */
const Store = {
  data: null,
  defaults() {
    // Glicko-2 starts at 1500 (RD 350). Puzzles keep their own 1200 start.
    const r = start => ({ elo: start, peak: start, games: 0, wins: 0, delta: 0, rd: 350, vol: 0.06, history: [start], scale: 2 });
    return {
      name: '', avatar: 0,
      ratings: { bullet: r(1500), blitz: r(1500), rapid: r(1500), puzzles: r(1200) },
      puzzle: { solved: [], bits: '', streak: 0, bestStreak: 0, attempts: 0 },
      daily: { results: {}, best: 0 },
      recent: [],
      settings: { theme: 'green', pieces: 'modern', coords: true, legal: true, evalBar: true, anim: true, premove: true, autoQueen: false, sound: true, lang: 'fa', reviewSpeed: 'fast' },
      setup: { mode: 'ai', bot: 'kian', color: 'r', tc: '600,0', rated: true, autoFlip: false }
    };
  },
  /** Deep-merge defaults into (possibly partial / old / imported) data and coerce types, so every key always exists. */
  normalize(d) {
    const def = this.defaults();
    if (!d || typeof d !== 'object' || Array.isArray(d)) return def;
    // The old local Elo started at 800. That seed is not a measured rating, so an
    // unplayed bullet/blitz/rapid row becomes the Glicko-2 start (1500, RD 350).
    // A row that was actually played is shifted by +700 once: games, wins and the
    // shape of the history stay, and the number now sits on the same origin as
    // Glicko-2. `scale: 2` stops a second pass from adding 700 again. Puzzles
    // already started at 1200 and are not shifted.
    if (d.ratings && typeof d.ratings === 'object') {
      for (const k of ['bullet', 'blitz', 'rapid']) {
        const r = d.ratings[k];
        if (!r || typeof r !== 'object' || r.scale === 2) continue;
        const games = r.games | 0, wins = r.wins | 0, elo = Number(r.elo);
        const peak = r.peak == null ? elo : Number(r.peak);
        const hist = Array.isArray(r.history) ? r.history : [];
        const seed = games === 0 && wins === 0 && elo === 800 && peak === 800 && (hist.length === 0 || (hist.length === 1 && Number(hist[0]) === 800));
        if (seed) { r.elo = 1500; r.peak = 1500; r.history = [1500]; r.rd = 350; r.vol = 0.06; }
        else {
          const shift = n => Math.round(Number(n) + 700);
          if (Number.isFinite(elo)) r.elo = shift(elo);
          if (Number.isFinite(peak)) r.peak = shift(peak);
          if (hist.length) r.history = hist.map(shift);
          if (r.rd == null) r.rd = Math.max(50, Math.round(350 / Math.sqrt(1 + Math.max(0, games) / 5)));
          if (r.vol == null) r.vol = 0.06;
        }
        r.scale = 2;
      }
      const p = d.ratings.puzzles;
      if (p && typeof p === 'object' && p.scale !== 2) {
        if (p.rd == null) p.rd = 350;
        if (p.vol == null) p.vol = 0.06;
        p.scale = 2;
      }
    }
    const merge = (a, b) => { for (const k in b) { if (a[k] === undefined || a[k] === null || typeof a[k] !== typeof b[k] || Array.isArray(a[k]) !== Array.isArray(b[k])) a[k] = b[k]; else if (typeof b[k] === 'object' && !Array.isArray(b[k])) merge(a[k], b[k]); } return a; };
    const out = merge(d, def);
    out.name = String(out.name || '').slice(0, 24); out.avatar = Math.abs(parseInt(out.avatar, 10) || 0);
    if (!Array.isArray(out.recent)) out.recent = []; out.recent = out.recent.slice(0, 30);
    out.puzzle.solved = [...new Set(out.puzzle.solved.map(String))];
    return out;
  },
  /** Active namespace owner: user id, or null for the guest. Data is fetched by the caller through `Backend`. */
  owner: null,
  load(data, owner = null) { this.owner = owner || null; this.data = this.normalize(data); return this.data; },
  /** Persist through the storage adapter (local: synchronous write; cloud: async upsert). Errors never break play. */
  save() {
    if (!this.data || typeof Backend === 'undefined') return;
    try { const p = Backend.saveUserData(this.owner, this.data); if (p && p.catch) p.catch(e => console.info('[store] save deferred:', e && e.message)); } catch (_) { }
  },
  /** Reset ratings/progress of the active namespace only; keeps name, avatar and language. */
  reset() { const keep = { lang: this.data.settings.lang, name: this.data.name, avatar: this.data.avatar }; this.data = this.defaults(); this.data.settings.lang = keep.lang; this.data.name = keep.name; this.data.avatar = keep.avatar; this.save(); }
};
function eloUpdate(cat, oppElo, score) {
  const r = Store.data.ratings[cat];
  const K = r.games < 20 ? 40 : r.elo >= 2000 ? 16 : 24;
  const exp = 1 / (1 + Math.pow(10, (oppElo - r.elo) / 400));
  let delta = Math.round(K * (score - exp));
  if (score === 1 && delta < 1) delta = 1;
  if (score === 0 && delta > -1) delta = -1;
  const old = r.elo;
  r.elo = Math.max(100, r.elo + delta); r.peak = Math.max(r.peak, r.elo); r.delta = r.elo - old; r.games++;
  if (score === 1) r.wins++;
  r.history.push(r.elo); if (r.history.length > 60) r.history.shift();
  Store.save();
  return { old, now: r.elo, delta: r.delta };
}
function leagueOf(peak) {
  // Cutoffs moved up by 700 with the rating origin, so a new 1500 player is still Bronze.
  const L = [[2900, '👑', 'Legend', 'افسانه', '#f7c631'], [2550, '💎', 'Master', 'استاد', '#a68cf2'], [2200, '🔷', 'Crystal', 'کریستال', '#5d9be0'],
    [1900, '🥇', 'Gold', 'طلایی', '#f0b429'], [1650, '🥈', 'Silver', 'نقره‌ای', '#cbd5e1'], [1400, '🥉', 'Bronze', 'برنز', '#d08a3a'], [0, '🪵', 'Wood', 'چوبی', '#a8a29e']];
  const x = L.find(l => peak >= l[0]); return { label: `${x[1]} ${LANG === 'fa' ? x[3] : x[2]}`, col: x[4] };
}

/* ============================ 4. SOUND (Web Audio synthesis, no audio files) ============================ */
const Sound = {
  ctx: null, master: null, noiseBuf: null,
  get enabled() { return !!(Store.data && Store.data.settings.sound); },
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0.7; this.master.connect(this.ctx.destination);
        const len = Math.floor(this.ctx.sampleRate * 0.25); this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      }
      this.resume();
    } catch (_) { this.ctx = null; this.master = null; this.noiseBuf = null; }
  },
  resume() {
    try { if (this.ctx && this.ctx.state === 'suspended') { const p = this.ctx.resume(); if (p && p.catch) p.catch(() => { }); } } catch (_) { }
  },
  // wooden "knock": band-passed noise burst + short low sine body
  knock(t, { freq = 1700, q = 1.4, gain = 0.9, dur = 0.07, body = 150, bodyGain = 0.5 } = {}) {
    const c = this.ctx;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(bp); bp.connect(g); g.connect(this.master); src.start(t); src.stop(t + dur + 0.02);
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(body, t); o.frequency.exponentialRampToValueAtTime(body * 0.55, t + dur);
    const og = c.createGain(); og.gain.setValueAtTime(bodyGain, t); og.gain.exponentialRampToValueAtTime(0.001, t + dur * 1.2);
    o.connect(og); og.connect(this.master); o.start(t); o.stop(t + dur * 1.3);
  },
  tone(t, f, dur, { type = 'sine', gain = 0.25, attack = 0.005 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  },
  play(type) {
    if (!this.enabled) return;
    if (!this.ctx) { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; this.unlock(); }
    else this.resume();
    if (!this.ctx || !this.noiseBuf) return;
    const t = this.ctx.currentTime + 0.005;
    try {
      switch (type) {
        case 'move': this.knock(t); break;
        case 'capture': this.knock(t, { freq: 2300, q: 0.9, gain: 1.2, dur: 0.06, body: 210, bodyGain: 0.55 }); this.knock(t + 0.035, { freq: 1300, gain: 0.7, dur: 0.07 }); break;
        case 'castle': this.knock(t); this.knock(t + 0.11, { freq: 1500 }); break;
        case 'check': this.knock(t, { gain: 0.7 }); this.tone(t + 0.01, 880, 0.16, { type: 'triangle', gain: 0.22 }); this.tone(t + 0.1, 698, 0.2, { type: 'triangle', gain: 0.2 }); break;
        case 'promote': this.knock(t, { gain: 0.6 }); [523, 659, 784, 1047].forEach((f, i) => this.tone(t + 0.02 + i * 0.065, f, 0.16, { type: 'triangle', gain: 0.17 })); break;
        case 'start': this.tone(t, 587, 0.18, { type: 'triangle', gain: 0.18 }); this.tone(t + 0.12, 880, 0.26, { type: 'triangle', gain: 0.18 }); break;
        case 'end': [392, 494, 587].forEach(f => this.tone(t, f, 0.9, { type: 'sine', gain: 0.12, attack: 0.02 })); this.tone(t + 0.25, 784, 0.7, { type: 'sine', gain: 0.1, attack: 0.02 }); break;
        case 'lowtime': this.tone(t, 1250, 0.05, { type: 'square', gain: 0.07 }); this.tone(t + 0.13, 1250, 0.05, { type: 'square', gain: 0.07 }); break;
        case 'premove': this.knock(t, { freq: 2600, gain: 0.35, dur: 0.04, bodyGain: 0.1 }); break;
        case 'illegal': this.tone(t, 180, 0.12, { type: 'square', gain: 0.06 }); break;
        case 'correct': [659, 880].forEach((f, i) => this.tone(t + i * 0.09, f, 0.2, { type: 'triangle', gain: 0.18 })); break;
        case 'wrong': this.tone(t, 300, 0.14, { type: 'sawtooth', gain: 0.07 }); this.tone(t + 0.12, 220, 0.2, { type: 'sawtooth', gain: 0.07 }); break;
      }
    } catch (_) { /* audio failures must never break gameplay */ }
  },
  forMove(mv, inCheck, gameOver) {
    if (gameOver) { this.play(mv.captured ? 'capture' : 'move'); setTimeout(() => this.play('end'), 140); return; }
    if (inCheck) this.play('check');
    else if (mv.promotion) this.play('promote');
    else if (mv.flags && (mv.flags.includes('k') || mv.flags.includes('q'))) this.play('castle');
    else if (mv.captured) this.play('capture');
    else this.play('move');
  }
};
['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, () => Sound.unlock(), { passive: true }));
