/* Glicko-2 (Mark Glickman). Ratings start at 1500 with RD 350.
   A player is provisional while RD is 110 or higher, and the UI shows "?" instead of a number.
   http://www.glicko.net/glicko/glicko2.pdf */
const Glicko2 = {
  TAU: 0.5,
  SCALE: 173.7178,
  update(player, results) {
    const mu = (player.rating - 1500) / this.SCALE;
    const phi = player.rd / this.SCALE;
    const sigma = player.vol == null ? 0.06 : player.vol;
    if (!results || !results.length) {
      const phiStar = Math.sqrt(phi * phi + sigma * sigma);
      const rd = Math.min(350, phiStar * this.SCALE);
      return { rating: player.rating, rd, vol: sigma };
    }
    const g = ph => 1 / Math.sqrt(1 + 3 * ph * ph / (Math.PI * Math.PI));
    const E = (m, mj, phj) => 1 / (1 + Math.exp(-g(phj) * (m - mj)));
    let invV = 0, dSum = 0;
    for (const r of results) {
      const mj = (r.rating - 1500) / this.SCALE;
      const phj = r.rd / this.SCALE;
      const gg = g(phj);
      const ee = E(mu, mj, phj);
      invV += gg * gg * ee * (1 - ee);
      dSum += gg * (r.score - ee);
    }
    const v = 1 / invV;
    const delta = v * dSum;
    const a = Math.log(sigma * sigma);
    const tau2 = this.TAU * this.TAU;
    const f = x => {
      const ex = Math.exp(x);
      const num = ex * (delta * delta - phi * phi - v - ex);
      const den = 2 * Math.pow(phi * phi + v + ex, 2);
      return num / den - (x - a) / tau2;
    };
    let A = a;
    let B;
    if (delta * delta > phi * phi + v) B = Math.log(delta * delta - phi * phi - v);
    else {
      let k = 1;
      while (f(a - k * this.TAU) < 0) k += 1;
      B = a - k * this.TAU;
    }
    let fA = f(A), fB = f(B);
    for (let i = 0; i < 80 && Math.abs(B - A) > 1e-6; i++) {
      const C = A + (A - B) * fA / (fB - fA);
      const fC = f(C);
      if (fC * fB <= 0) { A = B; fA = fB; }
      else fA = fA / 2;
      B = C; fB = fC;
    }
    const vol = Math.exp(A / 2);
    const phiStar = Math.sqrt(phi * phi + vol * vol);
    const phiP = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
    const muP = mu + phiP * phiP * dSum;
    return { rating: this.SCALE * muP + 1500, rd: this.SCALE * phiP, vol };
  },
  provisional(row) { return !row || row.rd == null || row.rd >= 110; },
  show(row) { return this.provisional(row) ? '?' : String(Math.round(row.rating)); }
};
if (typeof globalThis !== 'undefined') globalThis.Glicko2 = Glicko2;
