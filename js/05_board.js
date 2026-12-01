/* ============================ 6. BOARD UI (render, drag & drop, click-move, premove, arrows, promotion) ============================ */
const PieceArt = {
  urls: {},
  init() {
    for (const set in PIECE_SVGS) { this.urls[set] = {}; for (const k in PIECE_SVGS[set]) this.urls[set][k] = "url('data:image/svg+xml;charset=utf-8," + encodeURIComponent(PIECE_SVGS[set][k]).replace(/'/g, '%27') + "')"; }
  },
  url(code, set) { return (this.urls[set || Store.data.settings.pieces] || this.urls.modern)[code]; } // code e.g. 'wK'
};
const pieceCode = p => p.color + p.type.toUpperCase();

class BoardView {
  constructor(el, hooks) {
    this.el = el; this.hooks = hooks;
    this.orientation = 'w';
    this.fen = CFG.START_FEN;
    this.lastMove = null; this.checkSq = null; this.premove = null; this.badge = null;
    this.sysArrows = [];            // engine / hint arrows (not cleared by left click)
    this.marks = {}; this.arrows = []; // user drawings
    this.sel = null; this.dests = []; this.destMode = 'legal';
    this.drag = null; this.rdraw = null; this.promo = null; this.hoverSq = null;
    this.build();
    this.bind();
  }
  build() {
    this.el.innerHTML = `<div class="layer squares"></div><div class="layer hls"></div><div class="layer pieces"></div>
      <svg class="layer arrows" viewBox="0 0 8 8" preserveAspectRatio="none"></svg><div class="layer promo-layer hidden"></div>`;
    this.$sq = this.el.querySelector('.squares'); this.$hl = this.el.querySelector('.hls');
    this.$pc = this.el.querySelector('.pieces'); this.$ar = this.el.querySelector('.arrows'); this.$promo = this.el.querySelector('.promo-layer');
    this.renderSquares();
  }
  /* ---- geometry ---- */
  xy(sq) { const f = FILES.indexOf(sq[0]), r = +sq[1] - 1; return this.orientation === 'w' ? [f, 7 - r] : [7 - f, r]; }
  sqAt(clientX, clientY) {
    const rc = this.el.getBoundingClientRect();
    const x = Math.floor((clientX - rc.left) / rc.width * 8), y = Math.floor((clientY - rc.top) / rc.height * 8);
    if (x < 0 || x > 7 || y < 0 || y > 7) return null;
    return this.orientation === 'w' ? FILES[x] + (8 - y) : FILES[7 - x] + (y + 1);
  }
  pos(sq) { const [x, y] = this.xy(sq); return `left:${x * 12.5}%;top:${y * 12.5}%`; }
  renderSquares() {
    const coords = Store.data.settings.coords; let h = '';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const sq = this.orientation === 'w' ? FILES[x] + (8 - y) : FILES[7 - x] + (y + 1);
      const light = (x + y) % 2 === 0;
      let c = '';
      if (coords) { if (x === 0) c += `<span class="coord rk">${sq[1]}</span>`; if (y === 7) c += `<span class="coord fl">${sq[0]}</span>`; }
      h += `<div class="sq ${light ? 'l' : 'd'}" data-sq="${sq}">${c}</div>`;
    }
    this.$sq.innerHTML = h;
  }
  setOrientation(o) { if (o !== this.orientation) { this.orientation = o; this.renderSquares(); this.renderPieces(); this.renderOverlays(); } }
  /* ---- state ---- */
  setPosition(fen, { lastMove = null, animate = null, check = null } = {}) {
    const prevFen = this.fen; this.fen = fen; this.lastMove = lastMove; this.checkSq = check;
    this.cancelPromotion(true);
    if (this.drag) this.endDrag();
    this.sel = null; this.dests = [];
    this.renderPieces(Store.data.settings.anim && animate && prevFen !== fen ? animate : null);
    this.renderOverlays();
  }
  pieceMap(fen) {
    const m = {}; const rows = fen.split(' ')[0].split('/');
    for (let r = 0; r < 8; r++) { let f = 0; for (const ch of rows[r]) { if (/\d/.test(ch)) f += +ch; else { m[FILES[f] + (8 - r)] = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase(); f++; } } }
    return m;
  }
  renderPieces(anim) {
    const map = this.pieceMap(this.fen); const set = Store.data.settings.pieces;
    let h = '';
    const moving = {};
    if (anim) { // animate the moved piece (and castling rook) from their origin squares
      moving[anim.to] = anim.from;
      if (anim.flags && anim.flags.includes('k')) { const r = anim.to[1]; moving['f' + r] = 'h' + r; }
      if (anim.flags && anim.flags.includes('q')) { const r = anim.to[1]; moving['d' + r] = 'a' + r; }
    }
    for (const sq in map) {
      const from = moving[sq] || sq; const [x, y] = this.xy(from);
      h += `<div class="pc" data-sq="${sq}" style="background-image:${PieceArt.url(map[sq], set)};transform:translate(${x * 100}%,${y * 100}%)"></div>`;
    }
    this.$pc.innerHTML = h;
    if (anim) {
      this.el.style.setProperty('--anim-ms', CFG.ANIM_MS + 'ms');
      void this.$pc.offsetWidth; // force reflow so the transition runs
      for (const sq in moving) {
        const el = this.$pc.querySelector(`.pc[data-sq="${sq}"]`); if (!el) continue;
        const [x, y] = this.xy(sq); el.classList.add('anim'); el.style.transform = `translate(${x * 100}%,${y * 100}%)`;
      }
    }
  }
  renderOverlays() {
    const s = Store.data.settings; let h = '';
    if (this.lastMove) { h += `<div class="hl last" style="${this.pos(this.lastMove.from)}"></div><div class="hl last" style="${this.pos(this.lastMove.to)}"></div>`; }
    for (const sq in this.marks) h += `<div class="hl mark" style="${this.pos(sq)};background:${this.marks[sq]}"></div>`;
    if (this.premove) { h += `<div class="hl pre" style="${this.pos(this.premove.from)}"></div><div class="hl pre" style="${this.pos(this.premove.to)}"></div>`; }
    if (this.checkSq) h += `<div class="hl check" style="${this.pos(this.checkSq)}"></div>`;
    if (this.sel) h += `<div class="hl ${this.destMode === 'premove' ? 'pre' : 'sel'}" style="${this.pos(this.sel)}"></div>`;
    if (this.sel && s.legal) {
      const map = this.pieceMap(this.fen);
      for (const d of this.dests) { const occ = map[d.to] || d.ep; h += `<div class="hl ${occ ? 'ring' : 'dot'}" style="${this.pos(d.to)}"></div>`; }
    }
    if (this.drag && this.drag.active && this.hoverSq) h += `<div class="hl hover" style="${this.pos(this.hoverSq)}"></div>`;
    if (this.badge) h += `<div class="hl badge" style="${this.pos(this.badge.sq)}">${badgeSVG(this.badge.cls)}</div>`;
    this.$hl.innerHTML = h;
    this.renderArrows();
    this.el.classList.toggle('can-grab', !!this.hooks.movableColor());
  }
  arrowSVG(a, preview) {
    const [x1, y1] = this.xy(a.from), [x2, y2] = this.xy(a.to);
    const cx1 = x1 + .5, cy1 = y1 + .5, cx2 = x2 + .5, cy2 = y2 + .5;
    const dx = cx2 - cx1, dy = cy2 - cy1;
    const knight = (Math.abs(dx) === 1 && Math.abs(dy) === 2) || (Math.abs(dx) === 2 && Math.abs(dy) === 1);
    const w = 0.17, head = 0.42, hw = 0.38, op = preview ? 0.55 : (a.opacity || 0.82);
    let pts;
    if (knight) {
      const mx = Math.abs(dx) === 2 ? cx2 : cx1, my = Math.abs(dx) === 2 ? cy1 : cy2; // long leg first
      const ex = cx2 - Math.sign(cx2 - mx) * head, ey = cy2 - Math.sign(cy2 - my) * head;
      const leg1 = `M${cx1},${cy1} L${mx},${my} L${ex},${ey}`;
      const ang = Math.atan2(cy2 - my, cx2 - mx);
      return `<g opacity="${op}"><path d="${leg1}" fill="none" stroke="${a.color}" stroke-width="${w}" stroke-linejoin="miter"/>${this.headPath(cx2, cy2, ang, head, hw, a.color)}</g>`;
    }
    const len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
    const sx = cx1 + ux * 0.0, sy = cy1 + uy * 0.0, ex = cx2 - ux * head, ey = cy2 - uy * head;
    pts = `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${a.color}" stroke-width="${w}"/>`;
    return `<g opacity="${op}">${pts}${this.headPath(cx2, cy2, Math.atan2(uy, ux), head, hw, a.color)}</g>`;
  }
  headPath(x, y, ang, head, hw, col) {
    const bx = x - Math.cos(ang) * head, by = y - Math.sin(ang) * head;
    const px = -Math.sin(ang) * hw / 2, py = Math.cos(ang) * hw / 2;
    return `<polygon points="${x},${y} ${bx + px},${by + py} ${bx - px},${by - py}" fill="${col}"/>`;
  }
  renderArrows() {
    let h = '';
    for (const a of this.sysArrows) h += this.arrowSVG(a);
    for (const a of this.arrows) h += this.arrowSVG(a);
    if (this.rdraw && this.rdraw.to && this.rdraw.to !== this.rdraw.from) h += this.arrowSVG({ from: this.rdraw.from, to: this.rdraw.to, color: this.rdraw.color }, true);
    this.$ar.innerHTML = h;
  }
  setSysArrows(list) { this.sysArrows = list || []; this.renderArrows(); }
  setBadge(b) { this.badge = b; this.renderOverlays(); }
  setPremove(p) { this.premove = p; this.renderOverlays(); }
  clearDrawings() { if (Object.keys(this.marks).length || this.arrows.length) { this.marks = {}; this.arrows = []; this.renderOverlays(); } }
  deselect() { this.sel = null; this.dests = []; this.renderOverlays(); }
  /* ---- selection ---- */
  trySelect(sq) {
    const map = this.pieceMap(this.fen); const code = map[sq]; if (!code) return false;
    const color = code[0];
    if (this.hooks.movableColor() === color || this.hooks.movableColor() === 'both' && color === this.fen.split(' ')[1]) {
      const d = this.hooks.legalDests(sq); this.sel = sq; this.dests = d; this.destMode = 'legal'; this.renderOverlays(); return true;
    }
    if (Store.data.settings.premove && this.hooks.premoveColor() === color) {
      this.sel = sq; this.dests = premoveDests(this.fen, sq, color).map(to => ({ to })); this.destMode = 'premove'; this.renderOverlays(); return true;
    }
    return false;
  }
  attempt(from, to) {
    if (this.destMode === 'premove') {
      const promo = (this.pieceMap(this.fen)[from] || '')[1] === 'P' && (to[1] === '8' || to[1] === '1');
      this.hooks.onPremove({ from, to, promotion: promo ? 'q' : undefined });
      this.deselect(); return true;
    }
    if (!this.dests.some(d => d.to === to)) return false;
    const isPromo = this.dests.some(d => d.to === to && d.promotion);
    if (isPromo) {
      if (Store.data.settings.autoQueen) { this.hooks.onMove({ from, to, promotion: 'q' }); return true; }
      this.openPromotion(from, to); return true;
    }
    this.hooks.onMove({ from, to });
    return true;
  }
  /* ---- promotion chooser ---- */
  openPromotion(from, to) {
    const color = this.pieceMap(this.fen)[from][0];
    const [x, y] = this.xy(to); const up = y !== 0; // promoting at the bottom edge => stack upwards
    const pieces = ['Q', 'N', 'R', 'B'];
    // show the moved pawn on its target square while choosing
    const pcEl = this.$pc.querySelector(`.pc[data-sq="${from}"]`); if (pcEl) pcEl.style.visibility = 'hidden';
    this.promo = { from, to };
    this.$promo.innerHTML = `<div class="promo-back" data-act="cancel"></div>
      <div class="promo-box ${up ? 'up' : ''}" style="left:${x * 12.5}%;${up ? 'bottom:0' : 'top:0'}">
        ${pieces.map(p => `<div class="promo-opt" data-promo="${p.toLowerCase()}" style="background-image:${PieceArt.url(color + p)}" title="${p}"></div>`).join('')}
        <div class="promo-cancel" data-act="cancel">✕</div></div>`;
    this.$promo.classList.remove('hidden');
    this.hooks.onPromotionOpen && this.hooks.onPromotionOpen();
  }
  cancelPromotion(silent) {
    if (!this.promo) return;
    this.promo = null; this.$promo.classList.add('hidden'); this.$promo.innerHTML = '';
    if (!silent) { this.renderPieces(); this.deselect(); }
  }
  pickPromotion(piece) {
    if (!this.promo) return;
    const { from, to } = this.promo; this.promo = null; this.$promo.classList.add('hidden'); this.$promo.innerHTML = '';
    this.sel = null; this.dests = [];
    this.hooks.onMove({ from, to, promotion: piece });
  }
  /* ---- pointer interaction ---- */
  bind() {
    const el = this.el;
    el.addEventListener('contextmenu', e => e.preventDefault());
    this.$promo.addEventListener('pointerdown', e => {
      e.stopPropagation(); e.preventDefault();
      const opt = e.target.closest('[data-promo]'); if (opt) { this.pickPromotion(opt.dataset.promo); return; }
      if (e.target.closest('[data-act="cancel"]')) this.cancelPromotion(false);
    });
    el.addEventListener('pointerdown', e => this.onDown(e));
    el.addEventListener('pointermove', e => this.onMove(e));
    el.addEventListener('pointerup', e => this.onUp(e));
    el.addEventListener('pointercancel', () => { if (this.drag) { this.endDrag(); this.renderPieces(); this.renderOverlays(); } this.rdraw = null; this.renderArrows(); });
    el.addEventListener('lostpointercapture', () => { if (this.drag && this.drag.active) { this.endDrag(); this.renderPieces(); this.renderOverlays(); } });
  }
  drawColor(e) { return e.shiftKey ? '#e2463a' : e.ctrlKey || e.metaKey ? '#5fae3c' : e.altKey ? '#f2c12e' : '#f08a24'; }
  onDown(e) {
    if (this.promo) return;
    const sq = this.sqAt(e.clientX, e.clientY); if (!sq) return;
    if (e.button === 2) {
      e.preventDefault();
      if (this.premove || (this.sel && this.destMode === 'premove')) { this.hooks.onPremove(null); this.deselect(); this.rdraw = null; return; }
      this.rdraw = { from: sq, to: sq, color: this.drawColor(e) };
      try { el_capture(this.el, e.pointerId); } catch (_) { }
      return;
    }
    if (e.button !== 0) return;
    this.clearDrawings();
    if (this.hooks.beforeInteract && this.hooks.beforeInteract() === false) return;
    // click-to-move onto a destination of the currently selected piece
    if (this.sel && sq !== this.sel && this.dests.some(d => d.to === sq)) { this.attempt(this.sel, sq); return; }
    const wasSelected = this.sel === sq;
    if (this.trySelect(sq)) {
      this.drag = { sq, startX: e.clientX, startY: e.clientY, active: false, pointerId: e.pointerId, wasSelected };
      try { this.el.setPointerCapture(e.pointerId); } catch (_) { }
      e.preventDefault();
    } else if (this.sel) { this.deselect(); }
  }
  onMove(e) {
    if (this.rdraw) { const sq = this.sqAt(e.clientX, e.clientY); if (sq && sq !== this.rdraw.to) { this.rdraw.to = sq; this.renderArrows(); } return; }
    const d = this.drag; if (!d) return;
    if (!d.active) {
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 4) return;
      d.active = true;
      const rc = this.el.getBoundingClientRect(); const size = rc.width / 8;
      const code = this.pieceMap(this.fen)[d.sq];
      const g = document.createElement('div'); g.className = 'drag-ghost';
      g.style.width = g.style.height = size + 'px'; g.style.backgroundImage = PieceArt.url(code);
      document.body.appendChild(g); d.ghost = g; d.size = size;
      const orig = this.$pc.querySelector(`.pc[data-sq="${d.sq}"]`); if (orig) orig.classList.add('ghosted');
      this.el.classList.add('grabbing');
    }
    d.ghost.style.transform = `translate(${e.clientX - d.size / 2}px,${e.clientY - d.size / 2}px)`;
    const hs = this.sqAt(e.clientX, e.clientY);
    if (hs !== this.hoverSq) { this.hoverSq = hs; this.renderOverlays(); }
  }
  onUp(e) {
    if (this.rdraw && e.button === 2) {
      const r = this.rdraw; this.rdraw = null;
      const to = this.sqAt(e.clientX, e.clientY) || r.to;
      if (to === r.from) { if (this.marks[to] === r.color) delete this.marks[to]; else this.marks[to] = r.color; }
      else { const i = this.arrows.findIndex(a => a.from === r.from && a.to === to); if (i >= 0 && this.arrows[i].color === r.color) this.arrows.splice(i, 1); else { if (i >= 0) this.arrows.splice(i, 1); this.arrows.push({ from: r.from, to, color: r.color }); } }
      this.renderOverlays(); return;
    }
    const d = this.drag; if (!d) return;
    const drop = this.sqAt(e.clientX, e.clientY);
    const wasActive = d.active;
    this.endDrag();
    if (wasActive) {
      if (drop && drop !== d.sq && this.attempt(d.sq, drop)) return;
      this.renderPieces(); this.renderOverlays();
      if (drop && drop !== d.sq) { this.deselect(); }
      return;
    }
    // simple click: clicking an already-selected piece toggles it off
    if (d.wasSelected && drop === d.sq) this.deselect();
  }
  endDrag() {
    const d = this.drag; if (!d) return;
    if (d.ghost) d.ghost.remove();
    const orig = this.$pc.querySelector('.pc.ghosted'); if (orig) orig.classList.remove('ghosted');
    this.el.classList.remove('grabbing'); this.hoverSq = null;
    try { this.el.releasePointerCapture(d.pointerId); } catch (_) { }
    this.drag = null;
  }
}
function el_capture(el, id) { if (el.setPointerCapture) el.setPointerCapture(id); }
