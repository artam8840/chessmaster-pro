/* ============================ 13. SELF-TEST (window.runChessSelfTest) ============================ */
window.runChessSelfTest = async function runChessSelfTest(opts = {}) {
  const results = []; const t0 = performance.now();
  const test = async (name, fn) => {
    try { const detail = await fn(); results.push({ test: name, status: 'PASS', detail: detail || '' }); }
    catch (e) { results.push({ test: name, status: 'FAIL', detail: e && e.message ? e.message : String(e) }); }
  };
  const assert = (c, msg) => { if (!c) throw new Error(msg || 'assertion failed'); };
  const play = (g, list) => { for (const m of list) { const r = g.move(m); assert(r, `illegal move ${JSON.stringify(m)} in ${g.fen}`); } return g; };
  const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(what + ' timed out after ' + ms + 'ms')), ms))]);

  await test('chess.js loaded (0.10.x API)', () => { assert(typeof Chess === 'function', 'Chess missing'); const c = new Chess(); assert(typeof c.in_threefold_repetition === 'function'); return `${c.moves().length} opening moves`; });
  await test('DOM: all required element IDs exist', () => {
    const ids = ['board', 'evalbar', 'eval-fill', 'eval-top', 'eval-bot', 'top-clock', 'bot-clock', 'top-name', 'bot-name', 'top-cap', 'bot-cap', 'movelist', 'op-eco', 'op-name', 'panel-setup', 'panel-game', 'panel-puzzles',
      'act-takeback', 'act-hint', 'act-draw', 'act-resign', 'act-review', 'act-new', 'nav-first', 'nav-prev', 'nav-next', 'nav-last', 'btn-flip', 'btn-io', 'modal-io', 'modal-gameover', 'modal-settings', 'modal-confirm', 'io-fen', 'io-pgn', 'io-input',
      'pz-rating', 'pz-streak', 'pz-hint', 'pz-next', 'pz-filter', 'review-wrap', 'engine-lines', 'btn-start', 'bot-grid', 'theme-grid', 'pieceset-grid', 'recent-body', 'elo-chart',
      'acct-chip', 'tb-acct', 'modal-accounts', 'modal-auth', 'modal-pw', 'view-profile', 'li-user', 'li-pass', 'su-user', 'su-pass', 'su-pass2', 'im-file', 'pf-stats', 'pf-pw-form', 'pf-export', 'pf-delete'];
    const missing = ids.filter(id => !document.getElementById(id)); assert(!missing.length, 'missing: ' + missing.join(', ')); return ids.length + ' ids';
  });
  await test('Castling kingside (O-O) moves king and rook', () => {
    const g = new GameState('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1'); const p = g.move({ from: 'e1', to: 'g1' });
    assert(p && p.san === 'O-O', 'O-O not played'); assert(g.chess.get('f1').type === 'r' && g.chess.get('g1').type === 'k', 'rook/king misplaced'); return p.san;
  });
  await test('Castling queenside (O-O-O)', () => { const g = new GameState('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R b KQkq - 0 1'); const p = g.move({ from: 'e8', to: 'c8' }); assert(p && p.san === 'O-O-O'); assert(g.chess.get('d8').type === 'r'); return p.san; });
  await test('Castling forbidden through an attacked square / out of check', () => {
    const g = new GameState('4k3/8/8/8/8/8/5r2/4K2R w K - 0 1'); assert(!g.legalFrom('e1').some(m => m.to === 'g1'), 'castled through attacked f1');
    const g2 = new GameState('4k3/8/8/8/8/8/4r3/4K2R w K - 0 1'); assert(!g2.legalFrom('e1').some(m => m.to === 'g1'), 'castled out of check'); return 'ok';
  });
  await test('Castling rights lost after king moved and returned', () => {
    const g = play(new GameState('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1'), [{ from: 'e1', to: 'f1' }, { from: 'a7', to: 'a6' }, { from: 'f1', to: 'e1' }, { from: 'a6', to: 'a5' }]);
    assert(!g.legalFrom('e1').some(m => m.to === 'g1' || m.to === 'c1'), 'castling still allowed'); return g.fen.split(' ')[2];
  });
  await test('En passant capture removes the pawn (and expires next move)', () => {
    const g = play(new GameState(), ['e4', 'a6', 'e5', 'd5']); const p = g.move({ from: 'e5', to: 'd6' });
    assert(p && p.flags.includes('e') && p.san === 'exd6', 'ep not played'); assert(!g.chess.get('d5'), 'captured pawn still on d5');
    const g2 = play(new GameState(), ['e4', 'a6', 'e5', 'd5', 'Nf3', 'a5']); assert(!g2.legalFrom('e5').some(m => m.to === 'd6'), 'ep did not expire'); return p.san;
  });
  await test('Promotion: queen, under-promotion, and missing piece is rejected', () => {
    const g = new GameState('8/4P1k1/8/8/8/8/6K1/8 w - - 0 1');
    assert(g.move({ from: 'e7', to: 'e8' }) === null, 'promotion without piece accepted');
    const q = g.clone().move({ from: 'e7', to: 'e8', promotion: 'q' }); assert(q && q.san.startsWith('e8=Q'), 'queen promo failed');
    const n = g.move({ from: 'e7', to: 'e8', promotion: 'n' }); assert(n && n.san.startsWith('e8=N'), 'knight promo failed'); return q.san + ' / ' + n.san;
  });
  await test('Pins: absolutely pinned piece cannot leave the line', () => { const g = new GameState('4k3/4r3/8/8/8/8/4B3/4K3 w - - 0 1'); assert(g.legalFrom('e2').length === 0, 'pinned bishop moved'); return 'ok'; });
  await test('Double check: only king moves are legal', () => { const g = new GameState('4k3/8/8/8/3Q4/3n4/8/r3K3 w - - 0 1'); assert(g.chess.in_check(), 'not in check'); const ms = g.allLegal(); assert(ms.length && ms.every(m => m.piece === 'k'), 'non-king move allowed: ' + ms.filter(m => m.piece !== 'k').map(m => m.san)); return ms.length + ' king moves'; });
  await test('Checkmate detection (Fool\'s mate)', () => { const g = play(new GameState(), ['f3', 'e5', 'g4', 'Qh4#']); const s = g.status(); assert(s.over && s.reason === 'checkmate' && s.result === '0-1'); return s.result; });
  await test('Stalemate detection', () => { const g = new GameState('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'); const s = g.status(); assert(s.over && s.reason === 'stalemate', JSON.stringify(s)); return 'ok'; });
  await test('Threefold repetition', () => { const g = play(new GameState(), ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8']); const s = g.status(); assert(s.over && s.reason === 'threefold', JSON.stringify(s)); return 'ok'; });
  await test('Insufficient material (K+B vs K)', () => { const g = new GameState('8/8/4k3/8/8/2B5/8/4K3 w - - 0 1'); assert(g.status().reason === 'insufficient'); return 'ok'; });
  await test('50-move rule', () => { const g = new GameState('8/8/4k3/8/8/2R5/8/4K3 w - - 99 80'); g.move({ from: 'c3', to: 'c4' }); assert(g.status().reason === 'fifty', JSON.stringify(g.status())); return 'ok'; });
  await test('Flag-fall vs insufficient material is a draw', () => { assert(!Rules.canMate('8/8/4k3/8/8/8/8/2B1K3 w - - 0 1', 'w')); assert(Rules.canMate('8/8/4k3/8/8/8/P7/4K3 w - - 0 1', 'w')); return 'ok'; });
  await test('FEN validation rejects bad positions', () => { assert(!Rules.validateFen('8/8/8/8/8/8/8/8 w - - 0 1').ok); assert(!Rules.validateFen('rnbqkbnr/pppppppp/8/8 w').ok); assert(Rules.validateFen(CFG.START_FEN).ok); return 'ok'; });
  await test('PGN export → import round-trip (with headers)', () => {
    const g = play(new GameState(), ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6']);
    const pgn = g.pgn({ White: 'Tester', Black: 'Bot' }, '*'); assert(/\[White "Tester"\]/.test(pgn) && pgn.includes('1. e4 c5'), 'bad PGN text');
    const g2 = new GameState(); assert(g2.loadPgn(pgn), 'import failed'); assert(g2.fen === g.fen && g2.length === 10, 'position mismatch'); return g2.length + ' plies';
  });
  await test('PGN from a custom FEN keeps SetUp/FEN', () => { const g = new GameState('8/4P1k1/8/8/8/8/6K1/8 w - - 0 1'); g.move({ from: 'e7', to: 'e8', promotion: 'q' }); const pgn = g.pgn(); assert(pgn.includes('[FEN "8/4P1k1') && pgn.includes('[SetUp "1"]')); const g2 = new GameState(); assert(g2.loadPgn(pgn) && g2.fen === g.fen); return 'ok'; });
  await test('Opening detection (ECO dictionary)', () => {
    const g = play(new GameState(), ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6']); const o = Openings.forGame(g, g.length);
    assert(o && /Najdorf/.test(o.name), 'got ' + (o && o.name)); const q = Openings.forGame(play(new GameState(), ['d4', 'd5', 'c4', 'e6']), 4); assert(q && /Queen's Gambit Declined/.test(q.name), 'QGD got ' + (q && q.name));
    return `${o.eco} ${o.name} · ${Openings.map.size} positions`;
  });
  await test('Puzzle set integrity (every solution replayed with chess.js)', () => { const bad = Puzzles.verifyAll(); assert(!bad.length, 'bad puzzles: ' + bad.join(',')); const th = {}; PUZZLES.forEach(p => th[p.theme] = (th[p.theme] || 0) + 1); return PUZZLES.length + ' puzzles ' + JSON.stringify(th); });
  await test('Premove geometry helper', () => { const d = premoveDests(CFG.START_FEN, 'g1', 'w'); assert(d.includes('f3') && d.includes('h3') && d.includes('e2'), d.join(',')); return d.join(' '); });

  /* ---------- accounts: run against an isolated in-memory registry so real accounts are never touched ---------- */
  const memStore = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), dump: () => [...m.values()].join('\n') }; };
  const hex = u => Array.from(u, b => b.toString(16).padStart(2, '0')).join('');
  await test('Accounts: PBKDF2-SHA256 (pure JS) matches RFC test vectors and WebCrypto', async () => {
    const e = s => utf8(s);
    assert(hex(CryptoJS256.sha256(e('abc'))) === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'sha256(abc)');
    assert(hex(await CryptoJS256.pbkdf2(e('password'), e('salt'), 1)) === '120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b', 'pbkdf2 c=1');
    assert(hex(await CryptoJS256.pbkdf2(e('password'), e('salt'), 4096)) === 'c5e478d59288c841aa530db6845c4c8d962893a001ce4e11a4963873aa98134a', 'pbkdf2 c=4096');
    let wc = 'n/a (no crypto.subtle here)';
    if (PasswordHash.webCrypto) { const salt = B64.enc(PasswordHash.randomSalt()); const a = await PasswordHash.derive('pässwörd', salt, 3000), b = await PasswordHash.derive('pässwörd', salt, 3000, true); assert(a.hash === b.hash, 'WebCrypto vs JS mismatch'); wc = a.impl + ' = js'; }
    return 'RFC vectors ok · ' + wc;
  });
  await test('Accounts: sign-up validation (unique case-insensitive usernames, length, confirm)', async () => {
    const A = makeAccounts(memStore(), { iter: 500 }); A.boot();
    const r1 = await A.signup({ username: 'Alice', password: 'secret1', confirm: 'secret1' }); assert(r1.ok, 'signup failed ' + r1.error);
    const bad = [[{ username: 'alice', password: 'secret1', confirm: 'secret1' }, 'errUserTaken'], [{ username: 'ab', password: 'secret1', confirm: 'secret1' }, 'errUserLen'], [{ username: 'bad name', password: 'secret1', confirm: 'secret1' }, 'errUserChars'], [{ username: 'guest', password: 'secret1', confirm: 'secret1' }, 'errUserReserved'], [{ username: 'bob', password: '123', confirm: '123' }, 'errPwShort'], [{ username: 'bob', password: 'secret1', confirm: 'secret2' }, 'errPwMatch']];
    for (const [args, code] of bad) { const r = await A.signup(args); assert(!r.ok && r.error === code, `${JSON.stringify(args.username)} → ${r.error}, expected ${code}`); }
    assert(A.meta.users.length === 1, 'invalid sign-ups must not create accounts'); return '1 created, 6 rejected';
  });
  await test('Accounts: passwords are never stored in plain text', async () => {
    const st = memStore(), A = makeAccounts(st, { iter: 500 }); A.boot();
    await A.signup({ username: 'carol', password: 'Tr0ub4dor&3', confirm: 'Tr0ub4dor&3' });
    assert(!st.dump().includes('Tr0ub4dor&3'), 'plain password found in storage'); const c = A.find('CAROL').cred;
    assert(c.algo === 'PBKDF2-SHA256' && B64.dec(c.salt).length === 16 && B64.dec(c.hash).length === 32, 'credential shape'); return 'salted PBKDF2 only';
  });
  await test('Accounts: log in (wrong / right password, case-insensitive) + lockout', async () => {
    const A = makeAccounts(memStore(), { iter: 500 }); A.boot();
    await A.signup({ username: 'Dave', password: 'hunter22', confirm: 'hunter22', remember: false }); A.logout();
    const w = await A.login('dave', 'hunter23'); assert(!w.ok && w.error === 'errBadLogin' && !A.current, 'wrong password accepted');
    const nu = await A.login('nobody', 'hunter22'); assert(!nu.ok && nu.error === 'errBadLogin', 'unknown user');
    const ok = await A.login('DAVE', 'hunter22', true); assert(ok.ok && A.current && A.current.username === 'Dave', 'right password rejected');
    assert(A.meta.lastUser === A.current.id, 'remember me not stored');
    A.logout(); for (let i = 0; i < 3; i++) await A.login('dave', 'nope');
    const lk = await A.login('dave', 'hunter22'); assert(!lk.ok && lk.error === 'errLocked' && lk.wait > 0, 'no lockout after 3 failures');
    return 'wrong rejected, right accepted, locked ' + lk.wait + 's';
  });
  await test('Accounts: ratings, settings and games are isolated per user (and from guest)', async () => {
    const A = makeAccounts(memStore(), { iter: 500 }); A.boot();
    const a = (await A.signup({ username: 'erin', password: 'passw0rd', confirm: 'passw0rd' })).user;
    const b = (await A.signup({ username: 'frank', password: 'passw0rd', confirm: 'passw0rd' })).user;
    const da = A.loadData(a.id); da.ratings.blitz.elo = 1555; da.settings.theme = 'blue'; da.settings.lang = 'en'; da.settings.sound = false; da.recent.unshift({ opp: 'X', res: 'W', tc: '3+2', delta: 9, date: 'today', pgn: '1. e4 *' }); da.puzzle.streak = 7; A.saveData(a.id, da);
    const db = A.loadData(b.id), dg = A.loadData(null), da2 = A.loadData(a.id);
    assert(da2.ratings.blitz.elo === 1555 && da2.settings.theme === 'blue' && da2.recent.length === 1 && da2.puzzle.streak === 7, 'A data not persisted');
    for (const [nm, d] of [['B', db], ['guest', dg]]) assert(d.ratings.blitz.elo === 1500 && d.settings.theme === 'green' && d.settings.sound === true && d.recent.length === 0 && d.puzzle.streak === 0, nm + ' was affected by A');
    assert(A.dataKey(a.id) !== A.dataKey(b.id) && A.dataKey(a.id) !== A.dataKey(null), 'namespaces collide');
    return 'A changed · B + guest untouched';
  });
  await test('Accounts: first account can adopt pre-accounts (guest) progress', async () => {
    const st = memStore(); const legacy = Store.defaults(); legacy.ratings.rapid.elo = 1333; legacy.ratings.rapid.games = 5; st.setItem(CFG.STORE_KEY, JSON.stringify(legacy));
    const A = makeAccounts(st, { iter: 500 }); A.boot();
    assert(A.loadData(null).ratings.rapid.elo === 1333 && A.guestHasProgress(), 'legacy profile not migrated to guest');
    const u = (await A.signup({ username: 'gina', password: 'passw0rd', confirm: 'passw0rd', adoptGuest: true })).user;
    assert(A.loadData(u.id).ratings.rapid.elo === 1333 && A.loadData(null).ratings.rapid.elo === 1500, 'adoption failed'); return 'legacy → guest → first account';
  });
  await test('Accounts: change password, log out, delete account', async () => {
    const st = memStore(), A = makeAccounts(st, { iter: 500 }); A.boot();
    const u = (await A.signup({ username: 'hank', password: 'oldpass1', confirm: 'oldpass1' })).user;
    assert(!(await A.changePassword(u.id, 'WRONG', 'newpass1', 'newpass1')).ok, 'change with wrong current password');
    assert((await A.changePassword(u.id, 'oldpass1', 'newpass1', 'newpass1')).ok, 'change failed');
    A.logout(); assert(!A.current && !A.meta.lastUser, 'logout did not clear session');
    assert(!(await A.login('hank', 'oldpass1')).ok && (await A.login('hank', 'newpass1')).ok, 'new password not effective');
    assert(!(await A.deleteAccount(u.id, 'bad')).ok, 'delete without correct password');
    assert((await A.deleteAccount(u.id, 'newpass1')).ok && !A.find('hank') && !A.current && st.getItem(A.dataKey(u.id)) === null, 'delete incomplete');
    return 'changed · logged out · deleted';
  });
  await test('Accounts: export → import round trip (another device)', async () => {
    const A = makeAccounts(memStore(), { iter: 500 }); A.boot();
    const u = (await A.signup({ username: 'Ivy', displayName: 'Ivy Q', password: 'movepass', confirm: 'movepass', avatar: 3 })).user;
    const d = A.loadData(u.id); d.ratings.bullet.elo = 1777; d.settings.pieces = 'classic'; d.puzzle.solved = ['abc12']; A.saveData(u.id, d);
    const json = JSON.stringify(A.exportAccount(u.id)); assert(!json.includes('movepass'), 'export leaks password');
    const B = makeAccounts(memStore(), { iter: 500 }); B.boot(); const p = B.parseExport(json); assert(p.ok, 'parse ' + p.error);
    assert(!(await B.importAccount(p.file, 'wrong!!')).ok, 'import accepted wrong password');
    const r = await B.importAccount(p.file, 'movepass'); assert(r.ok, 'import failed ' + r.error);
    const d2 = B.loadData(r.user.id); assert(d2.ratings.bullet.elo === 1777 && d2.settings.pieces === 'classic' && d2.puzzle.solved[0] === 'abc12' && r.user.displayName === 'Ivy Q' && r.user.avatar === 3, 'data mismatch after import');
    B.logout(); assert((await B.login('ivy', 'movepass')).ok, 'login after import');
    assert((await B.importAccount(p.file, 'movepass')).error === 'needReplace', 'existing account not protected');
    const C = makeAccounts(memStore(), { iter: 500 }); C.boot(); await C.signup({ username: 'ivy', password: 'other123', confirm: 'other123' });
    assert((await C.importAccount(p.file, 'movepass')).error === 'errImportTaken', 'different account with same name overwritten');
    assert(!B.parseExport('{"nope":1}').ok && !B.parseExport('not json').ok, 'bad files accepted'); return 'round trip ok · conflicts guarded';
  });
  await test('Accounts: pure-JS fallback stores its own iteration count; boot needs no hashing', async () => {
    const was = PasswordHash.subtleBroken; PasswordHash.subtleBroken = true;
    try {
      const c = await PasswordHash.create('fallback1', 120000); assert(c.impl === 'js' && c.iter === CFG.PBKDF2_ITER_JS, 'js cred iter ' + c.iter + ' ' + c.impl);
      assert(await PasswordHash.verify('fallback1', c) && !(await PasswordHash.verify('fallback2', c)), 'verify with stored iter');
    } finally { PasswordHash.subtleBroken = was; }
    let hashed = 0; const orig = PasswordHash.derive; PasswordHash.derive = function () { hashed++; return orig.apply(this, arguments); };
    try { const st = memStore(); const A = makeAccounts(st, { iter: 500 }); A.boot(); await A.signup({ username: 'boot1', password: 'bootpass', confirm: 'bootpass', remember: true }); hashed = 0; const B = makeLocalBackend(makeAccounts(st, { iter: 500 })); const u = await B.init(); await B.getUserData(u && u.id); assert(u && u.username === 'boot1' && hashed === 0, 'remember-me boot hashed ' + hashed + 'x'); }
    finally { PasswordHash.derive = orig; }
    return 'js iter ' + CFG.PBKDF2_ITER_JS + ' stored · auto-login without crypto';
  });
  await test('Backend adapter: interface + local backend round trip', async () => {
    assertBackend(Backend); const B = makeLocalBackend(makeAccounts(memStore(), { iter: 500 }));
    assert(B.kind === 'local' && B.capabilities && !B.capabilities.cloud, 'capabilities');
    assert((await B.init()) === null && B.currentUser() === null, 'fresh backend has a session');
    const su = await B.signUp({ username: 'Zed', password: 'zedpass1', confirm: 'zedpass1', avatar: 2 }); assert(su.ok && su.user.username === 'Zed' && !('cred' in su.user), 'signUp leaks cred / failed');
    const d = await B.getUserData(su.user.id); d.settings.theme = 'ice'; await B.saveUserData(su.user.id, d);
    const g = { id: 'gtest1', opp: 'Bot', res: 'W' }; await B.saveGame(su.user.id, g); await B.saveGame(su.user.id, g);
    const games = await B.listGames(su.user.id); assert(games.length === 1 && games[0].id === 'gtest1', 'saveGame not idempotent: ' + games.length);
    assert((await B.getUserData(null)).settings.theme !== 'ice', 'user settings leaked to guest');
    await B.logOut(); assert(B.currentUser() === null, 'logOut'); assert(!(await B.logIn('zed', 'nope!!')).ok, 'wrong pw accepted');
    const li = await B.logIn('ZED', 'zedpass1'); assert(li.ok && B.currentUser().id === su.user.id, 'logIn');
    assert((await B.getUserData(li.user.id)).settings.theme === 'ice', 'data not persisted'); assert((await B.listAccounts()).length === 1, 'listAccounts');
    let threw = false; try { assertBackend({ init() { } }); } catch (_) { threw = true; } assert(threw, 'incomplete backend accepted');
    return BACKEND_METHODS.length + ' methods · games idempotent · isolated';
  });
  await test('Glicko-2 matches Glickman\'s worked example', () => {
    const r = Glicko2.update({ rating: 1500, rd: 200, vol: 0.06 }, [
      { rating: 1400, rd: 30, score: 1 },
      { rating: 1550, rd: 100, score: 0 },
      { rating: 1700, rd: 300, score: 0 }
    ]);
    assert(Math.abs(r.rating - 1464.06) < 0.02, 'rating ' + r.rating);
    assert(Math.abs(r.rd - 151.52) < 0.02, 'rd ' + r.rd);
    assert(Math.abs(r.vol - 0.05999) < 0.0001, 'vol ' + r.vol);
    assert(Glicko2.provisional({ rd: 350 }) && !Glicko2.provisional({ rd: 80 }) && Glicko2.show({ rating: 1500, rd: 350 }) === '?', 'provisional');
    return r.rating.toFixed(2) + ' / RD ' + r.rd.toFixed(2);
  });
  await test('Ratings: unplayed 800 seed becomes 1500; played ratings move once and keep their games', () => {
    const fresh = Store.normalize(null);
    assert(fresh.ratings.rapid.elo === 1500 && fresh.ratings.rapid.rd === 350 && fresh.ratings.puzzles.elo === 1200, 'fresh start ' + fresh.ratings.rapid.elo);
    const old = { ratings: {
      blitz: { elo: 800, peak: 800, games: 0, wins: 0, delta: 0, history: [800] },
      rapid: { elo: 1333, peak: 1400, games: 5, wins: 3, delta: 8, history: [800, 900, 1333] },
      puzzles: { elo: 1288, peak: 1300, games: 4, wins: 3, history: [1200, 1288] }
    } };
    const m = Store.normalize(JSON.parse(JSON.stringify(old)));
    assert(m.ratings.blitz.elo === 1500 && m.ratings.blitz.games === 0 && m.ratings.blitz.history[0] === 1500 && m.ratings.blitz.rd === 350, 'seed not migrated');
    assert(m.ratings.rapid.elo === 2033 && m.ratings.rapid.peak === 2100 && m.ratings.rapid.games === 5 && m.ratings.rapid.wins === 3 && m.ratings.rapid.history.join(',') === '1500,1600,2033', 'played rating ' + m.ratings.rapid.elo + ' ' + m.ratings.rapid.history);
    assert(m.ratings.puzzles.elo === 1288 && m.ratings.puzzles.games === 4, 'puzzle rating was shifted');
    const again = Store.normalize(JSON.parse(JSON.stringify(m)));
    assert(again.ratings.rapid.elo === 2033 && again.ratings.blitz.elo === 1500, 'migration ran twice');
    assert(leagueOf(1500).label.indexOf('Bronze') >= 0 || leagueOf(1500).label.indexOf('برنز') >= 0, 'new player league ' + leagueOf(1500).label);
    return '1500 start · 1333 → 2033 once · puzzles kept';
  });
  await test('Review model: win% and accuracy curve', () => {
    assert(Math.abs(Review.winPct({ type: 'cp', value: 0 }) - 50) < 1e-9); assert(Review.winPct({ type: 'mate', value: 3 }) === 100); assert(Review.moveAccuracy(0) > 99.9 && Review.moveAccuracy(40) < 20);
    const sac = { piece: 'q', color: 'w', to: 'h7', fenAfter: 'r1b2rk1/pp3ppQ/2n5/8/8/8/PPP2PPP/R1B1K2R b KQ - 0 1', captured: 'p' }; assert(Review.isSacrifice(sac), 'queen sac not detected');
    const fen = CFG.START_FEN;
    const miss = { color: 'w', uci: 'a2a3', fenBefore: fen, fenAfter: fen, piece: 'p', san: 'a3', to: 'a3' };
    const mateBefore = { score: { type: 'mate', value: 1 }, best: 'f3f7', second: null };
    const dumped = { score: { type: 'cp', value: 20 }, best: null };
    assert(Review.classify(miss, mateBefore, dumped, 24, null).cls === 'blunder', 'missed mate');
    const hit = { color: 'w', uci: 'f3f7', fenBefore: fen, fenAfter: fen, piece: 'q', san: 'Qxf7', to: 'f7' };
    assert(Review.classify(hit, mateBefore, { score: { type: 'mate', value: 1 }, terminal: 'mate', best: null }, 24, null).cls === 'best', 'top move');
    const tiny = Review.classify(miss, { score: { type: 'cp', value: 80 }, best: 'e2e4', second: { type: 'cp', value: 40 } }, { score: { type: 'cp', value: 30 }, best: null }, 24, null);
    assert(tiny.cls === 'excellent' || tiny.cls === 'good' || tiny.cls === 'inaccuracy', 'small loss class ' + tiny.cls);
    return 'ok';
  });
  await test('Daily puzzle uses the Tehran day, one slot, and a streak that a missed day resets', () => {
    assert(Daily.dayKey(new Date('2026-12-01T20:29:00Z')) === '2026-12-01', 'before Tehran midnight');
    assert(Daily.dayKey(new Date('2026-12-01T20:30:00Z')) === '2026-12-02', 'after Tehran midnight');
    const slot = Daily.slot('2026-12-01', 19998);
    assert(slot === Daily.slot('2026-12-01', 19998) && slot !== Daily.slot('2026-12-02', 19998), 'slot not stable');
    assert(Daily.streak({ '2026-12-01': 'solved' }, '2026-12-02') === 1, 'streak still alive today');
    assert(Daily.streak({ '2026-12-01': 'solved' }, '2026-12-03') === 0, 'missed day did not reset');
    assert(Daily.streak({ '2026-12-01': 'solved', '2026-12-02': 'failed' }, '2026-12-02') === 0, 'failure did not end the streak');
    assert(Daily.apply({ '2026-12-01': 'solved' }, '2026-12-01', 'failed')['2026-12-01'] === 'solved', 'second result replaced the first');
    assert(Daily.best({ '2026-12-01': 'solved', '2026-12-02': 'solved', '2026-12-04': 'solved' }) === 2, 'best streak');
    return 'Tehran slot ' + slot;
  });
  await test('Clock: countdown, increment and flag detection', async () => {
    let flagged = null; const ck = new ChessClock({ onFlag: c => { flagged = c; } }); ck.setup(1, 2); ck.ms = { w: 600, b: 600 };
    ck.start('w'); await sleep(250); const rem = ck.remaining('w'); assert(rem < 450 && rem > 200, 'w remaining ' + rem.toFixed(0));
    ck.punch('w'); assert(ck.ms.w > 2000, 'increment not applied: ' + ck.ms.w.toFixed(0)); assert(ck.running === 'b');
    await withTimeout(new Promise(r => { const iv = setInterval(() => { if (flagged) { clearInterval(iv); r(); } }, 20); }), 2500, 'flag');
    assert(flagged === 'b', 'flag not detected'); ck.stop(); return `w after inc ${(ck.ms.w / 1000).toFixed(2)}s, b flagged`;
  });
  await test('Engine responds with a legal best move (non-blocking)', async () => {
    const kind = await withTimeout(Engines.player.init(), 30000, 'engine init');
    assert(kind === 'stockfish' || kind === 'builtin', 'no engine');
    const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 2 3';
    const r = await withTimeout(Engines.player.search({ fen, depth: 8, movetime: 1500, skill: 20 }), 20000, 'search');
    assert(r.bestmove, 'no bestmove'); const c = new Chess(fen); assert(c.move(Rules.parseUci(r.bestmove)), 'illegal bestmove ' + r.bestmove);
    return `${kind}${Engines.player.thread === 'main' ? ' (main-thread, time-sliced)' : ''}: bestmove ${r.bestmove}${r.bestmove === 'f3f7' ? ' (finds Qxf7#)' : ''}`;
  });
  await test('Engine: cancelling mid-search never desyncs (stale result discarded)', async () => {
    const e = Engines.player; await e.init();
    const p1 = e.search({ fen: CFG.START_FEN, movetime: 3000, skill: 20 }); await sleep(120); e.cancelAll();
    const p2 = e.search({ fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', depth: 6, movetime: 1500, skill: 20 });
    const [r1, r2] = await withTimeout(Promise.all([p1, p2]), 20000, 'cancel/search');
    assert(r1.cancelled, 'first search not marked cancelled'); assert(!r2.cancelled && r2.bestmove === 'd1d8', 'second search wrong: ' + r2.bestmove); return 'r1 cancelled, r2 = ' + r2.bestmove;
  });
  await test('Mate score reported as M# by the engine', async () => {
    const e = Engines.analyst; await withTimeout(e.init(), 30000, 'analyst init');
    const r = await withTimeout(e.search({ fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', depth: 6, movetime: 1500 }), 20000, 'mate search');
    const l = r.lines[0]; assert(l && l.score.type === 'mate' && l.score.value === 1, 'score ' + JSON.stringify(l && l.score)); App.scheduleEval(); return fmtScore(l.score);
  });

  const passed = results.filter(r => r.status === 'PASS').length, failed = results.length - passed;
  const ms = Math.round(performance.now() - t0);
  if (!opts.quiet) {
    console.log(`%c ChessMaster Pro self-test: ${passed}/${results.length} PASS ${failed ? `(${failed} FAIL)` : ''} in ${ms}ms `, `background:${failed ? '#ca3431' : '#81b64c'};color:#fff;font-weight:bold;padding:2px 6px;border-radius:3px`);
    for (const r of results) console.log(`${r.status === 'PASS' ? '✅ PASS' : '❌ FAIL'}  ${r.test}${r.detail ? '  — ' + r.detail : ''}`);
  }
  return { passed, failed, total: results.length, ms, engine: Engines.player.kind, results };
};
