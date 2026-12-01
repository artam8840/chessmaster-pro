/* ============================ 8. CLOCK (monotonic, drift-free, increment, low-time, flag) ============================ */
class ChessClock {
  constructor({ onTick, onFlag, onLow } = {}) {
    this.onTick = onTick || (() => { }); this.onFlag = onFlag || (() => { }); this.onLow = onLow || (() => { });
    this.base = 0; this.inc = 0; this.ms = { w: 0, b: 0 }; this.running = null; this.since = 0; this.timer = null; this.flagged = null; this.lowFired = { w: false, b: false };
  }
  get unlimited() { return this.base === 0; }
  lowThreshold() { return Math.max(10000, Math.min(30000, this.base * 1000 * 0.1)); }
  setup(baseSec, incSec) { this.stop(); this.base = baseSec; this.inc = incSec; this.ms = { w: baseSec * 1000, b: baseSec * 1000 }; this.flagged = null; this.lowFired = { w: false, b: false }; this.onTick(); }
  remaining(c) { if (this.running === c) return Math.max(0, this.ms[c] - (performance.now() - this.since)); return this.ms[c]; }
  start(c) {
    if (this.unlimited || this.flagged) return;
    this.commit(); this.running = c; this.since = performance.now();
    if (!this.timer) this.timer = setInterval(() => this.tick(), 100);
    this.onTick();
  }
  commit() { if (this.running) { this.ms[this.running] = Math.max(0, this.ms[this.running] - (performance.now() - this.since)); this.since = performance.now(); } }
  /** Called right after `mover` completes a move: bank elapsed time, add increment, start opponent. */
  punch(mover, startOpponent = true) {
    if (this.unlimited || this.flagged) return;
    if (this.running === mover) { this.commit(); this.ms[mover] += this.inc * 1000; }
    if (this.ms[mover] >= this.lowThreshold()) this.lowFired[mover] = false;
    this.running = null;
    if (startOpponent) this.start(mover === 'w' ? 'b' : 'w'); else this.onTick();
  }
  stop() { this.commit(); this.running = null; if (this.timer) { clearInterval(this.timer); this.timer = null; } this.onTick(); }
  pause() { this.commit(); const r = this.running; this.running = null; if (this.timer) { clearInterval(this.timer); this.timer = null; } return r; }
  snapshot() { this.commit(); return { w: this.ms.w, b: this.ms.b }; }
  restore(s) { if (s) { this.ms = { w: s.w, b: s.b }; this.since = performance.now(); this.lowFired = { w: false, b: false }; } this.onTick(); }
  tick() {
    if (!this.running) return;
    const c = this.running, rem = this.remaining(c);
    if (rem <= 0) { this.ms[c] = 0; this.running = null; this.flagged = c; clearInterval(this.timer); this.timer = null; this.onTick(); this.onFlag(c); return; }
    if (!this.lowFired[c] && rem < this.lowThreshold() && this.base >= 60) { this.lowFired[c] = true; this.onLow(c); }
    this.onTick();
  }
  static fmt(ms, unlimited) {
    if (unlimited) return '∞';
    if (ms < 10000) { const s = Math.max(0, ms) / 1000; return `0:${s.toFixed(1).padStart(4, '0')}`; }
    const s = Math.ceil(ms / 1000); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`;
  }
}

/* ============================ 9. OPENINGS (ECO dictionary keyed by position hash) ============================ */
const Openings = {
  map: null,
  hash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); },
  init() {
    this.map = new Map();
    for (const e of ECO_DATA.split(';')) {
      const a = e.indexOf(','), b = e.indexOf(',', a + 1), c = e.indexOf(',', b + 1);
      const h = e.slice(0, a), eco = e.slice(a + 1, b), fam = ECO_FAMILIES[parseInt(c < 0 ? e.slice(b + 1) : e.slice(b + 1, c), 36)];
      const rest = c < 0 ? '' : e.slice(c + 1);
      this.map.set(h, { eco, name: rest ? `${fam}: ${rest}` : fam });
    }
  },
  lookupFen(fen) { if (!this.map) this.init(); return this.map.get(this.hash(fen.split(' ').slice(0, 4).join(' '))) || null; },
  /** Most specific named opening reached at or before `ply`. */
  forGame(game, ply) {
    for (let i = Math.min(ply, game.length); i >= 1; i--) { const o = this.lookupFen(game.fenAt(i)); if (o) return o; }
    return null;
  },
  POPULAR: [
    ['Italian Game', 'e4 e5 Nf3 Nc6 Bc4'], ['Ruy Lopez', 'e4 e5 Nf3 Nc6 Bb5'], ['Sicilian Defense: Najdorf Variation', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'],
    ['French Defense', 'e4 e6 d4 d5'], ['Caro-Kann Defense', 'e4 c6 d4 d5'], ["Queen's Gambit Declined", 'd4 d5 c4 e6'], ["Queen's Gambit Accepted", 'd4 d5 c4 dxc4'],
    ["King's Indian Defense", 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6'], ['Nimzo-Indian Defense', 'd4 Nf6 c4 e6 Nc3 Bb4'], ['London System', 'd4 d5 Bf4 Nf6 e3'],
    ['English Opening', 'c4 e5'], ['Scandinavian Defense', 'e4 d5 exd5 Qxd5'], ['Slav Defense', 'd4 d5 c4 c6'], ['Pirc Defense', 'e4 d6 d4 Nf6 Nc3 g6'],
    ['Scotch Game', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4'], ["King's Gambit", 'e4 e5 f4'], ['Dutch Defense', 'd4 f5'], ['Grünfeld Defense', 'd4 Nf6 c4 g6 Nc3 d5']
  ]
};
