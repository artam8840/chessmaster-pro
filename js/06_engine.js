/* ============================ 7. ENGINE (Stockfish in a Blob-URL Web Worker, built-in fallback in a worker or time-sliced on the main thread) ============================ */
/* Built-in fallback engine. Speaks a UCI subset (uci/isready/position/go/stop/setoption) through `scope`:
   inside a Worker scope = self; on the main thread scope = an in-page shim. The search is a generator that
   yields every few milliseconds, so on the main thread it runs in small setTimeout slices and the UI never freezes. */
function builtinEngineWorkerMain(scope) {
  const postMessage = s => scope.postMessage(s);
  const SLICE_MS = scope.sliceMs || 40;
  let sliceEnd = 0, running = null;
  const PV = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const PST = {
    p: [0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
    n: [-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
    b: [-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
    r: [0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
    q: [-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
    k: [-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20],
    ke: [-50,-30,-20,-20,-20,-20,-30,-50,-30,-10,0,0,0,0,-10,-30,-20,0,15,20,20,15,0,-20,-20,0,20,25,25,20,0,-20,-20,0,20,25,25,20,0,-20,-20,0,15,20,20,15,0,-20,-30,-10,0,0,0,0,-10,-30,-50,-30,-20,-20,-20,-20,-30,-50]
  };
  const F = 'abcdefgh';
  let B, turn, castle, ep, half, deadline, nodes, stopFlag, skill = 20;
  const alg = i => F[i & 7] + (8 - (i >> 3)), idx = a => (8 - +a[1]) * 8 + F.indexOf(a[0]);
  function load(fen) {
    const [pl, t, c, e, h] = fen.split(' '); B = new Array(64).fill(null); let i = 0;
    for (const ch of pl) { if (ch === '/') continue; if (/\d/.test(ch)) i += +ch; else { B[i++] = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toLowerCase(); } }
    turn = t; castle = c === '-' ? '' : c; ep = e && e !== '-' ? idx(e) : -1; half = +h || 0;
  }
  function attacked(sq, by) {
    const r = sq >> 3, c = sq & 7, pd = by === 'w' ? 1 : -1;
    for (const dc of [-1, 1]) { const rr = r + pd, cc = c + dc; if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && B[rr * 8 + cc] === by + 'p') return true; }
    for (const [a, b] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) { const rr = r + a, cc = c + b; if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && B[rr * 8 + cc] === by + 'n') return true; }
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const rr = r + a, cc = c + b; if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && B[rr * 8 + cc] === by + 'k') return true; }
    for (const [a, b, s] of [[-1,0,'rq'],[1,0,'rq'],[0,-1,'rq'],[0,1,'rq'],[-1,-1,'bq'],[-1,1,'bq'],[1,-1,'bq'],[1,1,'bq']]) {
      let rr = r + a, cc = c + b;
      while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { const p = B[rr * 8 + cc]; if (p) { if (p[0] === by && s.includes(p[1])) return true; break; } rr += a; cc += b; }
    }
    return false;
  }
  const king = col => B.indexOf(col + 'k');
  function gen(col) {
    const ms = [], opp = col === 'w' ? 'b' : 'w';
    for (let i = 0; i < 64; i++) {
      const p = B[i]; if (!p || p[0] !== col) continue; const t = p[1], r = i >> 3, c = i & 7;
      if (t === 'p') {
        const d = col === 'w' ? -1 : 1, sr = col === 'w' ? 6 : 1, pr = col === 'w' ? 0 : 7, f1 = i + d * 8;
        if (r + d >= 0 && r + d < 8 && !B[f1]) { if (r + d === pr) for (const q of 'qrbn') ms.push({ f: i, t: f1, pr: q }); else { ms.push({ f: i, t: f1 }); if (r === sr && !B[f1 + d * 8]) ms.push({ f: i, t: f1 + d * 8, dbl: 1 }); } }
        for (const dc of [-1, 1]) { const cc = c + dc, rr = r + d; if (cc < 0 || cc > 7 || rr < 0 || rr > 7) continue; const tt = rr * 8 + cc;
          if (B[tt] && B[tt][0] === opp) { if (rr === pr) for (const q of 'qrbn') ms.push({ f: i, t: tt, pr: q, cap: B[tt] }); else ms.push({ f: i, t: tt, cap: B[tt] }); }
          else if (tt === ep) ms.push({ f: i, t: tt, ep: 1, cap: opp + 'p' }); }
      } else if (t === 'n' || t === 'k') {
        const ds = t === 'n' ? [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]] : [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
        for (const [a, b] of ds) { const rr = r + a, cc = c + b; if (rr < 0 || rr > 7 || cc < 0 || cc > 7) continue; const tt = rr * 8 + cc; if (!B[tt] || B[tt][0] === opp) ms.push({ f: i, t: tt, cap: B[tt] }); }
        if (t === 'k' && !attacked(i, opp)) {
          if (col === 'w' && i === 60) { if (castle.includes('K') && B[63] === 'wr' && !B[61] && !B[62] && !attacked(61, 'b') && !attacked(62, 'b')) ms.push({ f: 60, t: 62, cs: 'K' }); if (castle.includes('Q') && B[56] === 'wr' && !B[57] && !B[58] && !B[59] && !attacked(59, 'b') && !attacked(58, 'b')) ms.push({ f: 60, t: 58, cs: 'Q' }); }
          if (col === 'b' && i === 4) { if (castle.includes('k') && B[7] === 'br' && !B[5] && !B[6] && !attacked(5, 'w') && !attacked(6, 'w')) ms.push({ f: 4, t: 6, cs: 'k' }); if (castle.includes('q') && B[0] === 'br' && !B[1] && !B[2] && !B[3] && !attacked(3, 'w') && !attacked(2, 'w')) ms.push({ f: 4, t: 2, cs: 'q' }); }
        }
      } else {
        const ds = t === 'r' ? [[-1,0],[1,0],[0,-1],[0,1]] : t === 'b' ? [[-1,-1],[-1,1],[1,-1],[1,1]] : [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
        for (const [a, b] of ds) { let rr = r + a, cc = c + b; while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { const tt = rr * 8 + cc; if (!B[tt]) ms.push({ f: i, t: tt }); else { if (B[tt][0] === opp) ms.push({ f: i, t: tt, cap: B[tt] }); break; } rr += a; cc += b; } }
      }
    }
    return ms;
  }
  function make(m) {
    const st = { cap: B[m.t], castle, ep, half, mv: B[m.f], turn }; const p = B[m.f], col = p[0];
    B[m.t] = m.pr ? col + m.pr : p; B[m.f] = null;
    if (m.ep) { const cs = col === 'w' ? m.t + 8 : m.t - 8; st.epc = B[cs]; B[cs] = null; }
    if (m.cs === 'K') { B[61] = 'wr'; B[63] = null; } else if (m.cs === 'Q') { B[59] = 'wr'; B[56] = null; } else if (m.cs === 'k') { B[5] = 'br'; B[7] = null; } else if (m.cs === 'q') { B[3] = 'br'; B[0] = null; }
    for (const [s, rm] of [[60, /[KQ]/g], [4, /[kq]/g], [63, /K/g], [56, /Q/g], [7, /k/g], [0, /q/g]]) if (m.f === s || m.t === s) castle = castle.replace(rm, '');
    ep = m.dbl ? (col === 'w' ? m.t + 8 : m.t - 8) : -1; half = p[1] === 'p' || m.cap ? 0 : half + 1; turn = col === 'w' ? 'b' : 'w';
    return st;
  }
  function unmake(m, st) {
    B[m.f] = st.mv; B[m.t] = st.cap; castle = st.castle; ep = st.ep; half = st.half; turn = st.turn; const col = st.mv[0];
    if (m.ep) B[col === 'w' ? m.t + 8 : m.t - 8] = st.epc;
    if (m.cs === 'K') { B[63] = 'wr'; B[61] = null; } else if (m.cs === 'Q') { B[56] = 'wr'; B[59] = null; } else if (m.cs === 'k') { B[7] = 'br'; B[5] = null; } else if (m.cs === 'q') { B[0] = 'br'; B[3] = null; }
  }
  function legal(col) { const out = [], opp = col === 'w' ? 'b' : 'w'; for (const m of gen(col)) { const st = make(m); if (!attacked(king(col), opp)) out.push(m); unmake(m, st); } return out; }
  function evaluate() { // from side-to-move perspective
    let s = 0, np = 0; for (let i = 0; i < 64; i++) { const p = B[i]; if (p && p[1] !== 'p' && p[1] !== 'k') np += PV[p[1]]; }
    const end = np < 2600;
    for (let i = 0; i < 64; i++) { const p = B[i]; if (!p) continue; const ix = p[0] === 'w' ? i : (7 - (i >> 3)) * 8 + (i & 7); const tb = p[1] === 'k' && end ? PST.ke : PST[p[1]]; const v = PV[p[1]] + tb[ix]; s += p[0] === 'w' ? v : -v; }
    return turn === 'w' ? s : -s;
  }
  const order = ms => ms.sort((a, b) => ((b.cap ? 10 * PV[b.cap[1]] - PV[B[b.f][1]] / 10 : 0) + (b.pr === 'q' ? 800 : 0)) - ((a.cap ? 10 * PV[a.cap[1]] - PV[B[a.f][1]] / 10 : 0) + (a.pr === 'q' ? 800 : 0)));
  function timeUp() { return (++nodes & 1023) === 0 && Date.now() > deadline ? (stopFlag = true) : stopFlag; }
  const shouldYield = () => (nodes & 127) === 0 && Date.now() > sliceEnd;
  function qs(a, b, d) {
    const sp = evaluate(); if (d <= 0) return sp; if (sp >= b) return b; if (sp > a) a = sp;
    if (timeUp()) return a;
    const opp = turn === 'w' ? 'b' : 'w', col = turn;
    for (const m of order(gen(col).filter(x => x.cap))) { const st = make(m); if (attacked(king(col), opp)) { unmake(m, st); continue; } const v = -qs(-b, -a, d - 1); unmake(m, st); if (v >= b) return b; if (v > a) a = v; }
    return a;
  }
  function* search(d, a, b, ply) {
    if (timeUp()) return 0;
    if (shouldYield()) yield;
    if (half >= 100) return 0;
    const ms = legal(turn);
    if (!ms.length) return attacked(king(turn), turn === 'w' ? 'b' : 'w') ? -100000 + ply : 0;
    if (d <= 0) return qs(a, b, 4);
    order(ms);
    let best = -Infinity;
    for (const m of ms) { const st = make(m); const v = -(yield* search(d - 1, -b, -a, ply + 1)); unmake(m, st); if (stopFlag) return best === -Infinity ? 0 : best; if (v > best) best = v; if (v > a) a = v; if (a >= b) break; }
    return best;
  }
  function* go(maxDepth, movetime) {
    const ms = legal(turn); if (!ms.length) { postMessage('info depth 0 score ' + (attacked(king(turn), turn === 'w' ? 'b' : 'w') ? 'mate 0' : 'cp 0')); postMessage('bestmove (none)'); return; }
    deadline = Date.now() + movetime; nodes = 0; stopFlag = false;
    order(ms); let bestM = ms[0], bestV = 0;
    for (let d = 1; d <= maxDepth; d++) {
      let a = -Infinity, curBest = null, curV = -Infinity; const scored = [];
      for (const m of ms) { const st = make(m); const v = -(yield* search(d - 1, -Infinity, -a, 1)); unmake(m, st); if (stopFlag && d > 1) break; scored.push([m, v]); if (v > curV) { curV = v; curBest = m; } if (v > a) a = v; }
      if (stopFlag && d > 1) break;
      bestM = curBest; bestV = curV;
      // skill emulation: occasionally prefer a slightly worse move
      if (skill < 20 && scored.length > 1) { scored.sort((x, y) => y[1] - x[1]); const margin = (20 - skill) * 18; const pool = scored.filter(s => s[1] >= curV - margin); const pick = pool[Math.floor(Math.random() * pool.length)]; bestM = pick[0]; }
      ms.sort((x, y) => (x === curBest ? -1 : y === curBest ? 1 : 0));
      const u = alg(bestM.f) + alg(bestM.t) + (bestM.pr || '');
      const sc = Math.abs(bestV) > 90000 ? 'mate ' + (bestV > 0 ? Math.ceil((100000 - bestV) / 2) : -Math.ceil((100000 + bestV) / 2)) : 'cp ' + Math.round(bestV);
      postMessage(`info depth ${d} multipv 1 score ${sc} nodes ${nodes} pv ${u}`);
      if (Math.abs(bestV) > 90000 || Date.now() > deadline) break;
    }
    postMessage('bestmove ' + alg(bestM.f) + alg(bestM.t) + (bestM.pr || ''));
  }
  function runSliced(gen) {
    running = gen;
    const step = () => {
      if (running !== gen || scope.dead) return;
      sliceEnd = Date.now() + SLICE_MS; let r;
      try { r = gen.next(); } catch (err) { running = null; postMessage('bestmove (none)'); return; }
      if (r.done) { running = null; return; }
      setTimeout(step, 0);
    };
    step();
  }
  scope.onmessage = e => {
    const line = String(e.data).trim();
    if (line === 'uci') { postMessage('id name ChessMaster Builtin'); postMessage('option name Skill Level type spin default 20 min 0 max 20'); postMessage('uciok'); }
    else if (line === 'isready') postMessage('readyok');
    else if (line.startsWith('setoption name Skill Level value')) skill = +line.split(' ').pop();
    else if (line.startsWith('position fen ')) {
      const rest = line.slice(13); const mi = rest.indexOf(' moves ');
      load(mi >= 0 ? rest.slice(0, mi) : rest);
      if (mi >= 0) for (const u of rest.slice(mi + 7).split(' ')) { const m = legal(turn).find(x => alg(x.f) + alg(x.t) + (x.pr || '') === u); if (m) make(m); }
    } else if (line === 'position startpos') load('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    else if (line.startsWith('go')) {
      const dm = line.match(/depth (\d+)/), tm = line.match(/movetime (\d+)/);
      if (running) return; // the host serialises jobs; never start two searches at once
      runSliced(go(dm ? Math.min(+dm[1], 6) : 6, tm ? +tm[1] : 1500));
    } else if (line === 'stop') stopFlag = true;
  };
}

function uciLines(data) {
  if (data == null) return [];
  if (typeof data === 'object') { if (typeof data.data === 'string') data = data.data; else if (typeof data.line === 'string') data = data.line; else return []; }
  return String(data).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
}
class UciEngine {
  constructor(label) {
    this.label = label; this.worker = null; this.kind = 'none'; this.ready = false; this.options = new Set();
    this.queue = []; this.active = null; this.seq = 0; this.listeners = []; this.sentOpts = {};
    this.readyPromise = null; this.settled = null; this.pendingSwap = null; this.thread = null;
  }
  static workerFromSource(src) {
    if (typeof Worker !== 'function' || typeof Blob !== 'function' || !window.URL || !URL.createObjectURL) throw new Error('Web Workers unavailable');
    const url = URL.createObjectURL(new Blob([src], { type: 'application/javascript' }));
    let w; try { w = new Worker(url); } finally { setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) { } }, 30000); }
    return w;
  }
  /** The built-in engine on the main thread, behind a Worker-shaped shim (async message passing, time-sliced search). */
  static inlineBuiltin() {
    const host = {
      onmessage: null, onerror: null, dead: false,
      postMessage(cmd) { if (host.dead) return; setTimeout(() => { if (host.dead || !scope.onmessage) return; try { scope.onmessage({ data: cmd }); } catch (e) { if (host.onerror) host.onerror({ message: e.message }); } }, 0); },
      terminate() { host.dead = true; scope.dead = true; }
    };
    const scope = { sliceMs: 10, dead: false, onmessage: null, postMessage(line) { if (host.dead) return; setTimeout(() => { if (!host.dead && host.onmessage) host.onmessage({ data: line }); }, 0); } };
    builtinEngineWorkerMain(scope);
    return host;
  }
  static builtinWorkerSource() { return '(' + builtinEngineWorkerMain.toString() + ')(self);'; }
  static workerFromUrl(url) {
    if (typeof Worker !== 'function') throw new Error('Web Workers unavailable');
    return new Worker(url);
  }
  /**
   * Never blocks app start. Resolves with the engine kind as soon as one is usable:
   * Stockfish if it loads within CFG.ENGINE_FALLBACK_MS, otherwise the built-in engine (worker, or main thread if
   * Workers are blocked). Stockfish keeps loading in the background and is hot-swapped in when it arrives and the
   * engine is idle. `settled` resolves once the final engine is known (Stockfish or "all CDNs failed").
   */
  init() {
    if (this.readyPromise) return this.readyPromise;
    let resolveReady, resolveSettled;
    this.readyPromise = new Promise(r => { resolveReady = r; });
    this.settled = new Promise(r => { resolveSettled = r; });
    const announce = () => { resolveReady(this.kind); try { if (typeof App !== 'undefined' && App.onEngineKind) App.onEngineKind(); } catch (_) { } };
    let builtinStarted = false;
    const startBuiltin = async () => {
      if (builtinStarted || this.ready) return; builtinStarted = true;
      try { const b = await this.spawnBuiltin(); if (!this.ready) this.adopt(b.w, 'builtin', b.options, b.thread); else try { b.w.terminate(); } catch (_) { } }
      catch (err) { console.warn(`[engine:${this.label}] built-in engine failed to start`, err); }
      announce();
    };
    const fallbackTimer = setTimeout(startBuiltin, CFG.ENGINE_FALLBACK_MS);
    (async () => {
      const canWorker = typeof Worker === 'function';
      if (canWorker && CFG.STOCKFISH_WORKER) {
        try {
          const r = await this.spawn(() => UciEngine.workerFromUrl(CFG.STOCKFISH_WORKER), CFG.ENGINE_LOAD_TIMEOUT);
          clearTimeout(fallbackTimer);
          r.build = 'Stockfish 18 NNUE';
          if (this.ready) { this.pendingSwap = { w: r.w, kind: 'stockfish', options: r.options, thread: 'worker', build: r.build }; this.pump(); }
          else this.adopt(r.w, 'stockfish', r.options, 'worker', r.build);
          announce(); resolveSettled('stockfish'); return;
        } catch (err) { console.info(`[engine:${this.label}] self-hosted Stockfish unavailable (${err.message}); trying CDNs.`); }
      }
      if (canWorker && typeof Blob === 'function') {
        for (const url of CFG.CDN.stockfish) {
          try {
            const r = await this.spawn(() => UciEngine.workerFromSource(`try{importScripts(${JSON.stringify(url)});}catch(e){postMessage('__load_error__ '+e.message);}`), CFG.ENGINE_LOAD_TIMEOUT);
            clearTimeout(fallbackTimer);
            if (this.ready) { this.pendingSwap = { w: r.w, kind: 'stockfish', options: r.options, thread: 'worker', build: 'Stockfish 10' }; this.pump(); }
            else this.adopt(r.w, 'stockfish', r.options, 'worker', 'Stockfish 10');
            announce(); resolveSettled(this.kind); return;
          } catch (err) { console.info(`[engine:${this.label}] Stockfish from ${url} unavailable (${err.message}); trying next source.`); }
        }
      } else console.info(`[engine:${this.label}] Web Workers unavailable; using the built-in engine on the main thread.`);
      clearTimeout(fallbackTimer); await startBuiltin(); resolveSettled(this.kind);
    })();
    return this.readyPromise;
  }
  /** Built-in engine: a Blob worker if allowed, otherwise the time-sliced main-thread shim. */
  async spawnBuiltin() {
    try { const r = await this.spawn(() => UciEngine.workerFromSource(UciEngine.builtinWorkerSource()), 3000); r.thread = 'worker'; return r; }
    catch (err) { console.info(`[engine:${this.label}] built-in worker unavailable (${err.message}); running it on the main thread.`); }
    const r = await this.spawn(() => UciEngine.inlineBuiltin(), 3000); r.thread = 'main'; return r;
  }
  /** Start a UCI endpoint and complete the uci/isready handshake. Resolves {w, options}; never touches the live engine. */
  spawn(factory, timeout) {
    return new Promise((resolve, reject) => {
      let w; const options = new Set();
      try { w = factory(); } catch (e) { reject(e); return; }
      let done = false;
      const fail = msg => { if (done) return; done = true; clearTimeout(tm); try { w.terminate(); } catch (_) { } reject(new Error(msg)); };
      const tm = setTimeout(() => fail('timeout'), timeout);
      w.onerror = ev => { if (ev && ev.preventDefault) ev.preventDefault(); fail((ev && ev.message) || 'worker error'); };
      w.onmessage = ev => {
        if (done) return;
        for (const line of uciLines(ev.data)) {
          if (line.startsWith('__load_error__')) { fail(line); return; }
          if (line.startsWith('option name ')) { const m = line.match(/^option name (.+?) type /); if (m) options.add(m[1]); }
          if (line === 'uciok') w.postMessage('isready');
          if (line === 'readyok') { done = true; clearTimeout(tm); resolve({ w, options }); }
        }
      };
      try { w.postMessage('uci'); } catch (e) { fail(e.message); }
    });
  }
  /** Make `w` the live engine (only called while idle). */
  adopt(w, kind, options, thread, build) {
    const old = this.worker;
    this.worker = w; this.kind = kind; this.options = options; this.thread = thread || 'worker'; this.buildName = build || this.buildName || ''; this.sentOpts = {}; this.ready = true;
    w.onmessage = e => { if (this.worker === w) for (const line of uciLines(e.data)) this.onLine(line); };
    w.onerror = ev => { if (ev && ev.preventDefault) ev.preventDefault(); if (this.worker === w) this.crash(ev); };
    if (old && old !== w) { try { old.terminate(); } catch (_) { } }
    if (this.options.has('Hash')) w.postMessage('setoption name Hash value 16');
    if (old) console.info(`[engine:${this.label}] switched to ${kind}`);
    try { if (typeof App !== 'undefined' && App.onEngineKind) App.onEngineKind(); } catch (_) { }
    this.pump();
  }
  crash(ev) {
    console.warn(`[engine:${this.label}] engine crashed; switching to built-in engine`, ev && ev.message);
    try { this.worker && this.worker.terminate(); } catch (_) { }
    this.worker = null; this.ready = false; this.kind = 'none';
    const a = this.active; this.active = null; if (a) { clearTimeout(a.watchdog); clearTimeout(a.watchdog2); a.resolve({ cancelled: true, error: 'crash', lines: [] }); }
    this.readyPromise = this.spawnBuiltin().then(b => { this.adopt(b.w, 'builtin', b.options, b.thread); return this.kind; }).catch(() => { this.kind = 'none'; return 'none'; });
    try { if (typeof App !== 'undefined' && App.onEngineKind) App.onEngineKind(); } catch (_) { }
  }
  send(cmd) { if (this.worker) this.worker.postMessage(cmd); }
  setOpt(name, value) {
    if (!this.options.has(name)) return;
    if (this.sentOpts[name] === String(value)) return;
    this.sentOpts[name] = String(value); this.send(`setoption name ${name} value ${value}`);
  }
  /** Queue a search. Resolves {bestmove, lines[], cancelled}. Scores are from the side-to-move's point of view. */
  search(opts, onInfo) {
    return new Promise(resolve => {
      const job = { id: ++this.seq, opts, onInfo, resolve, lines: [], cancelled: false };
      if (opts.exclusive) { for (const q of this.queue) q.resolve({ cancelled: true, lines: [] }); this.queue = []; if (this.active) { this.active.cancelled = true; this.send('stop'); } }
      this.queue.push(job); this.pump();
    });
  }
  cancelAll() { for (const q of this.queue) q.resolve({ cancelled: true, lines: [] }); this.queue = []; if (this.active && !this.active.cancelled) { this.active.cancelled = true; this.send('stop'); } }
  get busy() { return !!this.active || this.queue.length > 0; }
  pump() {
    if (!this.active && this.pendingSwap) { const p = this.pendingSwap; this.pendingSwap = null; this.adopt(p.w, p.kind, p.options, p.thread, p.build); return; }
    if (this.active || !this.ready || !this.queue.length) return;
    const job = this.queue.shift(); this.active = job; const o = job.opts;
    this.setOpt('MultiPV', o.multipv || 1);
    this.setOpt('Skill Level', o.skill ?? 20);
    if (this.options.has('UCI_LimitStrength')) { const lim = !!o.elo && this.options.has('UCI_Elo'); this.setOpt('UCI_LimitStrength', lim); if (lim) this.setOpt('UCI_Elo', o.elo); }
    if (o.newGame) this.send('ucinewgame');
    this.send('position fen ' + o.fen);
    let go = 'go';
    if (o.depth) go += ' depth ' + o.depth;
    if (o.movetime) go += ' movetime ' + o.movetime;
    if (!o.depth && !o.movetime) go += ' movetime 1000';
    this.send(go);
    // watchdog: never wait forever for "bestmove"
    const limit = (o.movetime || 4000) + 8000;
    job.watchdog = setTimeout(() => { if (this.active === job) { this.send('stop'); job.watchdog2 = setTimeout(() => { if (this.active === job) { this.active = null; job.resolve({ cancelled: true, error: 'watchdog', lines: job.lines }); this.pump(); } }, 3000); } }, limit);
  }
  onLine(line) {
    const job = this.active;
    if (line.startsWith('info') && job && line.includes(' score ') && line.includes(' pv ')) {
      const mp = +((line.match(/ multipv (\d+)/) || [])[1] || 1);
      const sc = line.match(/ score (cp|mate) (-?\d+)/); const dp = +((line.match(/ depth (\d+)/) || [])[1] || 0);
      const pv = line.split(' pv ')[1].trim().split(' ');
      if (!sc) return;
      if (line.includes(' lowerbound') || line.includes(' upperbound')) return;
      const entry = { multipv: mp, depth: dp, score: { type: sc[1], value: +sc[2] }, pv };
      job.lines[mp - 1] = entry;
      if (!job.cancelled && job.onInfo) try { job.onInfo(entry, job.lines); } catch (e) { console.error(e); }
    } else if (line.startsWith('bestmove')) {
      if (!job) return;
      clearTimeout(job.watchdog); clearTimeout(job.watchdog2);
      this.active = null;
      const bm = line.split(' ')[1];
      job.resolve({ bestmove: bm && bm !== '(none)' ? bm : null, lines: job.lines.filter(Boolean), cancelled: job.cancelled });
      this.pump();
    }
  }
}
const Engines = { player: new UciEngine('player'), analyst: new UciEngine('analyst') };
/** Convert a side-to-move score to White's point of view; returns {type:'cp'|'mate', value}. */
function whitePOV(score, turn) { return { type: score.type, value: turn === 'w' ? score.value : -score.value }; }
function scoreToCp(s) { if (!s) return 0; if (s.type === 'mate') return s.value > 0 ? 100000 - s.value * 100 : s.value < 0 ? -100000 - s.value * 100 : 0; return s.value; }
function fmtScore(s) {
  if (!s) return '0.0';
  if (s.type === 'mate') return s.value === 0 ? '#' : (s.value > 0 ? 'M' : '-M') + Math.abs(s.value);
  const v = s.value / 100; return (v > 0 ? '+' : '') + v.toFixed(Math.abs(v) >= 10 ? 0 : 1);
}
