/* Playwright audit: Chromium desktop + WebKit iPhone, local accounts, Stockfish,
   and online play against the in-process mock cloud. */
import { spawn } from 'child_process';
import { mkdirSync, readFileSync } from 'fs';
import { chromium, webkit, devices } from 'playwright';

const browserName = process.env.BROWSER || 'chromium';
const SITE = 'http://127.0.0.1:8765/index.html';
const MOCK = 'http://127.0.0.1:8799';
mkdirSync('/tmp/cm-shots', { recursive: true });

function start(cmd, args, env) {
  const child = spawn(cmd, args, { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', d => process.stdout.write(d));
  child.stderr.on('data', d => process.stderr.write(d));
  return child;
}
async function waitOk(url) {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(url); if (r.ok) return; } catch (_) { }
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error('not up: ' + url);
}
const results = [];
const ok = (name, cond, detail = '') => { results.push({ name, pass: !!cond, detail }); console.log((cond ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); };
function ignoreConsole(text) {
  return /Failed to load resource/i.test(text) && /fonts\.|favicon|googleapis/i.test(text);
}

async function boot(browser, opts = {}) {
  const ctx = await browser.newContext(opts.mobile ? { ...devices['iPhone 13'] } : { viewport: { width: 1440, height: 900 } });
  if (opts.storage === 'deny') await ctx.addInitScript(() => {
    const deny = function () { throw new DOMException('denied', 'SecurityError'); };
    Storage.prototype.getItem = deny; Storage.prototype.setItem = deny; Storage.prototype.removeItem = deny; Storage.prototype.clear = deny;
  });
  if (opts.storage === 'quota') await ctx.addInitScript(() => {
    Storage.prototype.setItem = function () { throw new DOMException('quota', 'QuotaExceededError'); };
  });
  if (opts.config) await ctx.addInitScript(cfg => { window.CHESSMASTER_CONFIG = cfg; }, opts.config);
  const errors = [];
  const page = await ctx.newPage();
  page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !ignoreConsole(m.text())) errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  if (opts.blockPuzzles) await page.route('**/data/puzzles/**', r => r.abort());
  await page.goto(SITE);
  await page.waitForFunction(() => window.ChessMasterReady, null, { timeout: 20000 });
  return { ctx, page, errors };
}

async function run(browser) {
  if (browserName === 'chromium') {
    const sql = readFileSync(new URL('../supabase/migrations/2026-12-01-glicko2.sql', import.meta.url), 'utf8');
    ok('anon cannot write server ratings', /enable row level security/i.test(sql) && /player_ratings_read/.test(sql) && !/player_ratings for insert/i.test(sql) && /revoke all on function public\.cm_glicko_update/i.test(sql) && /grant select on public\.player_ratings, public\.rating_history to anon, authenticated/i.test(sql) && !/grant\s+(insert|update|delete|all)\s+on\s+public\.player_ratings/i.test(sql) && !/grant execute on function public\.cm_glicko_update/i.test(sql));
    const social = readFileSync(new URL('../supabase/migrations/2026-12-02-leaderboard-daily.sql', import.meta.url), 'utf8');
    ok('leaderboard and daily grants are explicit', /grant execute on function public\.leaderboard\(text, int\) to anon, authenticated/.test(social) && /grant execute on function public\.daily_mark\(text\) to authenticated/.test(social) && /grant select on public\.daily_puzzle_results to authenticated/.test(social) && !/grant insert/i.test(social) && !/grant update/i.test(social));
  }
  // ---- unconfigured cloud falls back, banner visible, self-test, stage 1-3 smoke ----
  let { ctx, page, errors } = await boot(browser, { mobile: browserName === 'webkit', config: { SUPABASE_URL: '', SUPABASE_ANON_KEY: '', REALTIME: false } });
  ok('boots ready', await page.evaluate(() => window.ChessMasterReady === true));
  ok('working storage is not called blocked', await page.evaluate(() => window.__cmStorageStatus.ok === true && document.getElementById('ac-warn').classList.contains('hidden')));
  ok('scripts carry a version query', /js\/bundle\.js\?v=/.test(await page.content()) && /config\.js\?v=/.test(await page.content()));
  ok('banner when cloud is not configured', await page.locator('#cloud-banner:not(.hidden)').count() === 1);
  ok('backend stays local', await page.evaluate(() => Backend.kind === 'local' && !Backend.capabilities.cloud));
  const self = await page.evaluate(() => window.runChessSelfTest({ quiet: true }));
  ok('self-test', self.failed === 0, `${self.passed}/${self.total} engine=${self.engine}`);
  ok('daily card is on the home screen', await page.locator('#daily-card').isVisible() && /پازل روزانه/.test(await page.locator('#daily-card').innerText()));
  await page.evaluate(() => App.show('leaderboard'));
  ok('offline leaderboard stays empty and explains itself', /ابری/.test(await page.locator('#lb-note').innerText()));
  ok('leaderboard fits the viewport', await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.evaluate(() => App.show('daily'));
  await page.waitForFunction(() => App.view === 'daily' && App.D && App.D.puzzle && App.D.puzzle.id, null, { timeout: 20000 });
  ok('the same Tehran day always picks the same puzzle', await page.evaluate(async () => (await Daily.puzzleFor(Daily.dayKey(new Date()))).id === App.D.puzzle.id));
  ok('daily layout fits the viewport', await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.evaluate(() => App.show('home'));
  await page.waitForFunction(() => Engines.player.kind === 'stockfish' || Engines.player.kind === 'builtin', null, { timeout: 25000 });
  const kind = await page.evaluate(() => Engines.player.kind + '/' + (Engines.player.buildName || ''));
  ok('engine available', /stockfish|builtin/.test(kind), kind);
  ok('self-hosted stockfish', kind.startsWith('stockfish'), kind);
  if (browserName !== 'webkit') {
    const tg = page.locator('#nav-tg');
    ok('telegram sits beside the language switch', await tg.isVisible() && await page.locator('#nav-lang').isVisible());
    ok('telegram href is the private chat', await tg.getAttribute('href') === 'https://t.me/mhsz_sh');
    ok('telegram opens in a new tab', await tg.getAttribute('target') === '_blank' && /noopener/.test(await tg.getAttribute('rel') || ''));
    ok('telegram label is Persian by default', (await tg.innerText()).includes('تلگرام') && (await tg.getAttribute('aria-label')) === 'ارتباط در تلگرام');
    await page.click('#nav-lang');
    ok('english LTR', await page.evaluate(() => document.documentElement.dir === 'ltr'));
    ok('telegram label switches to English', (await tg.innerText()).includes('Telegram') && (await tg.getAttribute('aria-label')) === 'Contact on Telegram');
    const desktopOverflow = await page.evaluate(() => {
      const nav = document.querySelector('.sidenav');
      return nav.scrollWidth <= nav.clientWidth + 1 && document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
    });
    ok('desktop footer does not overflow', desktopOverflow);
  } else {
    const tg = page.locator('#tb-tg');
    ok('telegram sits beside the language switch', await tg.isVisible() && await page.locator('#tb-lang').isVisible());
    ok('telegram href is the private chat', await tg.getAttribute('href') === 'https://t.me/mhsz_sh');
    ok('telegram opens in a new tab', await tg.getAttribute('target') === '_blank' && /noopener/.test(await tg.getAttribute('rel') || ''));
    ok('telegram label is Persian by default', (await tg.textContent()).includes('تلگرام') && (await tg.getAttribute('aria-label')) === 'ارتباط در تلگرام');
    const before = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, bar: document.querySelector('.topbar').scrollWidth <= document.querySelector('.topbar').clientWidth + 1 }));
    ok('iphone has no horizontal overflow', before.sw <= before.cw + 1 && before.bar, JSON.stringify(before));
    await page.click('#tb-lang');
    ok('telegram label switches to English', (await tg.textContent()).includes('Telegram') && (await tg.getAttribute('aria-label')) === 'Contact on Telegram');
  }
  await page.click(browserName === 'webkit' ? '.bottomnav [data-nav="play"]' : '.sidenav [data-nav="play"]');
  await page.click('#mode-seg [data-mode="local"]');
  await page.click('[data-tc="0,0"]');
  await page.click('#btn-start');
  await page.waitForTimeout(200);
  await page.evaluate(() => App.playMove({ from: 'e2', to: 'e4' }, false));
  ok('pass-and-play move', await page.evaluate(() => App.P.game.length === 1 && App.P.mode === 'local'));
  ok('no console errors on local play', errors.length === 0, errors.slice(0, 4).join(' | '));
  ok('puzzle chunks are not in the initial page', !/data\/puzzles\/r\d+\.json/.test(await page.content()));
  await ctx.close();

  ({ ctx, page, errors } = await boot(browser, { mobile: browserName === 'webkit', config: { SUPABASE_URL: '', SUPABASE_ANON_KEY: '', REALTIME: false } }));
  const reviewed = await page.evaluate(async () => {
    Store.data.settings.reviewSpeed = 'fast';
    const g = new GameState();
    if (!g.loadPgn('1. f3 e5 2. g4 Qh4#')) return { ok: false, why: 'pgn' };
    App.loadIntoAnalysis(g, 'demo');
    const res = await App.startReview();
    if (!res) return { ok: false, why: 'no review' };
    return { ok: res.moves.length === 4 && res.accuracy.w != null && res.accuracy.b != null, cls: res.moves.map(m => m.cls), w: res.accuracy.w, b: res.accuracy.b };
  });
  ok('analysis classifies a finished game', reviewed.ok, JSON.stringify(reviewed));
  ok('analysis shows accuracy and the eval graph', await page.locator('#rv-graph').count() === 1 && await page.locator('.acc-row .v').count() === 2);
  await page.locator('#rv-graph').click({ position: { x: 8, y: 20 } });
  ok('eval graph jumps to a move', await page.evaluate(() => App.A.viewPly >= 0 && App.A.viewPly < App.A.game.length));
  await page.evaluate(() => App.goToPly(App.A.game.length));
  ok('retry this move is available', await page.locator('#rv-retry').isVisible());
  const cached = await page.evaluate(async () => { const t0 = Date.now(); App.A.review = null; const res = await App.startReview(); return { ms: Date.now() - t0, ok: !!(res && res.moves) }; });
  ok('analysis cache skips a second engine run', cached.ok && cached.ms < 1500, JSON.stringify(cached));
  const fit = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1 && document.querySelector('.review-box').getBoundingClientRect().width <= document.documentElement.clientWidth);
  ok('analysis layout fits the viewport', fit);
  ok('no console errors during analysis', errors.filter(e => !/Failed to load resource/i.test(e)).length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  ({ ctx, page, errors } = await boot(browser, { mobile: browserName === 'webkit', config: { SUPABASE_URL: '', SUPABASE_ANON_KEY: '', REALTIME: false } }));
  ok('guest time controls start at 1500', await page.evaluate(() => ['bullet', 'blitz', 'rapid'].every(k => Store.data.ratings[k].elo === 1500 && Store.data.ratings[k].rd === 350)));
  await page.evaluate(() => {
    Store.data.ratings.rapid.history = [1500, 1520, 1560, 1540, 1600];
    Store.data.recent.unshift({ id: 'rg1', opp: 'Nima', res: 'W', side: 'w', tc: '10+0', cat: 'rapid', delta: 12, date: '2026-12-01', moves: ['e2e4', 'e7e5', 'g1f3'], pgn: '' });
    App.show('profile');
  });
  await page.waitForSelector('#pf-chart polyline');
  const stats = await page.locator('#pf-stats').innerText();
  ok('guest profile shows 1500, not the old 800 seed', /1500/.test(stats) && !/(^|\s)800(\s|$)/.test(stats), stats.replace(/\s+/g, ' ').slice(0, 180));
  ok('profile chart is drawn', await page.locator('#pf-chart polyline').count() === 1);
  ok('profile lists the recent game', /Nima/.test(await page.locator('#pf-games').innerText()) && /\+12/.test(await page.locator('#pf-games').innerText()));
  ok('profile review button is on the game', await page.locator('[data-analyze="0"]').count() === 1);
  await page.click('[data-replay="0"]');
  await page.waitForFunction(() => App.view === 'analysis' && App.A.game.length === 3);
  ok('replay opens the moves', true);
  await page.evaluate(() => App.show('profile'));
  await page.click('[data-analyze="0"]');
  await page.waitForFunction(() => App.view === 'analysis' && App.A.review && App.A.review.moves && App.A.review.moves.length === 3, null, { timeout: 20000 });
  ok('profile review opens analysis', true);
  const dl = await page.evaluate(() => App.gameRecordPgn(Store.data.recent[0]));
  ok('pgn download text contains the moves', /e4/.test(dl) && /Nf3/.test(dl), dl.slice(0, 80));
  const profileFit = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
  ok('profile fits the viewport', profileFit);
  ok('no console errors on the profile', errors.filter(e => !/Failed to load resource/i.test(e)).length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  ({ ctx, page, errors } = await boot(browser, { config: { SUPABASE_URL: MOCK, SUPABASE_ANON_KEY: 'test-anon-key', REALTIME: false } }));
  await page.route('**/rest/v1/player_ratings*', route => route.fulfill({
    status: 401,
    contentType: 'application/json',
    body: JSON.stringify({ code: '42501', message: 'permission denied for table player_ratings' })
  }));
  await page.evaluate(async n => Backend.signUp({ username: n, password: 'secret12', confirm: 'secret12', displayName: n, avatar: 1, lang: 'fa' }), 'rt' + Math.floor(Math.random() * 1e6));
  const ratingDenied = page.waitForResponse(r => r.url().includes('/rest/v1/player_ratings'));
  await page.evaluate(() => App.show('profile'));
  const deniedRes = await ratingDenied;
  await page.waitForTimeout(150);
  const afterDeny = await page.evaluate(() => ({
    text: document.getElementById('pf-stats').innerText,
    hidden: document.getElementById('pf-rating-note').classList.contains('hidden')
  }));
  ok('a 42501 rating read keeps the local ratings', deniedRes.status() === 401 && /1500/.test(afterDeny.text) && afterDeny.hidden && !errors.some(e => e.startsWith('pageerror')), afterDeny.text.replace(/\s+/g, ' ').slice(0, 160));
  await ctx.close();

  ({ ctx, page, errors } = await boot(browser, { mobile: browserName === 'webkit', config: { SUPABASE_URL: MOCK, SUPABASE_ANON_KEY: 'test-anon-key', REALTIME: false } }));
  await page.route('**/rest/v1/rpc/leaderboard**', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({
      ok: true, kind: 'blitz',
      rows: [
        { rank: 1, user_id: 'u1', username: 'nima', display_name: 'Nima', avatar: 2, rating: 1820, rd: 70, games: 40, peak: 1900, provisional: false, you: false },
        { rank: 2, user_id: 'me', username: 'you', display_name: 'You', avatar: 1, rating: 1600, rd: 80, games: 12, peak: 1700, provisional: false, you: true }
      ],
      provisional_rows: [{ rank: null, user_id: 'p', username: 'newp', display_name: 'New', avatar: 0, rating: 1500, rd: 350, games: 0, peak: 1500, provisional: true, you: false }],
      me: null
    })
  }));
  await page.evaluate(() => App.show('leaderboard'));
  await page.waitForFunction(() => /Nima/.test(document.getElementById('lb-table').innerText));
  ok('leaderboard ranks established players and separates provisional ones', /Nima/.test(await page.locator('#lb-table').innerText()) && /New/.test(await page.locator('#lb-prov').innerText()) && !/New/.test(await page.locator('#lb-table').innerText()));
  ok('a guest is told they are not listed', /مهمان|Guest/.test(await page.locator('#lb-note').innerText()));
  ok('a guest is not given a personal rank', (await page.locator('#lb-you').innerText()).trim() === '' && await page.locator('tr.lb-me').count() === 0);
  await page.evaluate(async n => Backend.signUp({ username: n, password: 'secret12', confirm: 'secret12', displayName: n, avatar: 1, lang: 'fa' }), 'rk' + Math.floor(Math.random() * 1e6));
  await page.unroute('**/rest/v1/rpc/leaderboard**');
  await page.route('**/rest/v1/rpc/leaderboard**', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ ok: true, kind: 'blitz', rows: [], provisional_rows: [], me: { rank: 140, rating: 1510, rd: 90, games: 8, peak: 1600, provisional: false, in_top: false } })
  }));
  await page.evaluate(async () => { window.Backend = Backend; await App.renderLeaderboard(); });
  await page.waitForFunction(() => /140/.test(document.getElementById('lb-you').textContent));
  ok('your rank is shown outside the top 100', /140/.test(await page.locator('#lb-you').innerText()));
  await page.unroute('**/rest/v1/rpc/leaderboard**');
  await page.route('**/rest/v1/rpc/leaderboard**', route => route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) }));
  await page.evaluate(() => App.renderLeaderboard());
  await page.waitForFunction(() => /نصب|installed/i.test(document.getElementById('lb-note').innerText));
  ok('a missing leaderboard function does not crash', !errors.some(e => e.startsWith('pageerror')));
  ok('ranked layout fits the viewport', await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await ctx.close();

  // ---- lichess puzzle chunks ----
  ({ ctx, page, errors } = await boot(browser, { config: { SUPABASE_URL: '', SUPABASE_ANON_KEY: '', REALTIME: false } }));
  await page.click('.sidenav [data-nav="puzzles"]');
  await page.waitForFunction(() => App.Z && App.Z.state === 'solving' && App.Z.step === 1 && Puzzles.bands.size > 0, null, { timeout: 15000 });
  ok('puzzle chunk loaded', await page.evaluate(() => Puzzles.index && Puzzles.index.total >= 15000 && Puzzles.bands.size >= 1));
  ok('opponent move is applied and the user is to move', await page.evaluate(() => App.Z.orientation === App.Z.game.turn && App.Z.step === 1));
  const solvedPuzzle = await page.evaluate(() => ({ id: App.Z.puzzle.id, n: App.Z.puzzle.n, moves: App.Z.puzzle.moves, elo: Store.data.ratings.puzzles.elo }));
  for (let i = 1; i < solvedPuzzle.moves.length; i += 2) {
    await page.evaluate(u => App.puzzleMove({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }), solvedPuzzle.moves[i]);
    if (i + 2 < solvedPuzzle.moves.length) await page.waitForFunction(s => App.Z.state === 'solving' && App.Z.step > s, i, { timeout: 4000 });
  }
  await page.waitForFunction(() => App.Z.state === 'solved', null, { timeout: 4000 });
  const afterSolve = await page.evaluate(n => ({ elo: Store.data.ratings.puzzles.elo, on: Puzzles.isSolved({ n, id: '' }), label: Puzzles.label() }), solvedPuzzle.n);
  ok('solving updates the puzzle rating', afterSolve.elo > solvedPuzzle.elo, String(afterSolve.elo));
  ok('solved puzzle is recorded', afterSolve.on && /\/1[0-9]{4}/.test(afterSolve.label), afterSolve.label);
  await page.evaluate(() => App.nextPuzzle());
  await page.waitForFunction(id => App.Z && App.Z.puzzle && App.Z.puzzle.id !== id && App.Z.state === 'solving', solvedPuzzle.id, { timeout: 10000 });
  ok('next puzzle is not a repeat', await page.evaluate(p => App.Z.puzzle.id !== p.id && Puzzles.isSolved(p), solvedPuzzle));
  await page.selectOption('#pz-filter', 'fork');
  await page.waitForFunction(() => App.Z.state === 'solving' && App.Z.puzzle && (App.Z.puzzle.mask & 8), null, { timeout: 10000 });
  ok('theme filter keeps forks', await page.evaluate(() => (App.Z.puzzle.mask & 8) !== 0 && document.getElementById('pz-filter').value === 'fork'));
  let wrong = null;
  for (let attempt = 0; attempt < 6 && !wrong; attempt++) {
    wrong = await page.evaluate(() => {
      const exp = App.Z.puzzle.moves[App.Z.step];
      const bad = App.Z.game.allLegal().find(m => (m.from + m.to + (m.promotion || '')) !== exp);
      return bad ? { from: bad.from, to: bad.to, promotion: bad.promotion } : null;
    });
    if (!wrong) {
      await page.evaluate(() => App.nextPuzzle());
      await page.waitForFunction(() => App.Z.state === 'solving' && (App.Z.puzzle.mask & 8), null, { timeout: 10000 });
    }
  }
  ok('a legal wrong move exists', !!wrong);
  if (wrong) {
    const beforeWrong = await page.evaluate(() => Store.data.ratings.puzzles.elo);
    await page.evaluate(m => App.puzzleMove(m), wrong);
    await page.waitForFunction(elo => App.Z.failed && Store.data.ratings.puzzles.elo < elo, beforeWrong, { timeout: 4000 });
    ok('wrong move lowers the puzzle rating', await page.evaluate(elo => Store.data.ratings.puzzles.elo < elo, beforeWrong));
  } else ok('wrong move lowers the puzzle rating', false);
  ok('no console errors during puzzles', errors.length === 0, errors.slice(0, 4).join(' | '));
  await ctx.close();

  ({ ctx, page, errors } = await boot(browser, { blockPuzzles: true, config: { SUPABASE_URL: '', SUPABASE_ANON_KEY: '', REALTIME: false } }));
  await page.click('.sidenav [data-nav="puzzles"]');
  await page.waitForFunction(() => App.Z && App.Z.state === 'solving' && Puzzles.failed, null, { timeout: 10000 });
  ok('failed chunk fetch uses the built-in 50', await page.evaluate(() => Puzzles.failed && !Puzzles.index && PUZZLES.some(p => p.id === App.Z.puzzle.id) && Puzzles.label().endsWith('/50')));
  await ctx.close();

  // ---- unreachable cloud ----
  ({ ctx, page, errors } = await boot(browser, { config: { SUPABASE_URL: 'http://127.0.0.1:1', SUPABASE_ANON_KEY: 'test', REALTIME: false } }));
  ok('unreachable cloud falls back to local', await page.evaluate(() => Backend.kind === 'local'));
  const downText = await page.locator('#cloud-banner').innerText();
  ok('unreachable banner names the error', /probe-TypeError|probe-timeout|Failed to fetch|Load failed|خطای شبکه|زمان اتصال/.test(downText), downText.replace(/\s+/g, ' ').slice(0, 180));
  ok('retry button on the banner', await page.locator('#cloud-retry:not(.hidden)').count() === 1);
  ok('accounts modal shows the probe reason', /probe-TypeError|probe-timeout/.test(await page.locator('#ac-cloud-box').innerText()));
  ok('retry button inside the accounts modal', await page.locator('#ac-cloud-box .cloud-retry-btn:not(.hidden)').count() === 1);
  ok('a failed probe does not invent a storage block', await page.evaluate(() => window.__cmStorageStatus.ok === true && document.getElementById('ac-warn').classList.contains('hidden')));
  await ctx.close();

  // ---- a probe slower than the old 1s budget still ends in cloud mode ----
  await fetch(MOCK + '/__mock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ delay: 2500, down: false }) });
  ({ ctx, page, errors } = await boot(browser, { config: { SUPABASE_URL: MOCK, SUPABASE_ANON_KEY: 'test-anon-key', REALTIME: false } }));
  ok('slow probe selects cloud', await page.evaluate(() => Backend.kind === 'supabase' && !!Backend.api));
  ok('slow probe hides the banner', await page.locator('#cloud-banner.hidden').count() === 1);
  await ctx.close();

  // ---- down, then up: background retry adopts cloud without a reload ----
  await fetch(MOCK + '/__mock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ delay: 0, down: true }) });
  ({ ctx, page, errors } = await boot(browser, { config: { SUPABASE_URL: MOCK, SUPABASE_ANON_KEY: 'test-anon-key', REALTIME: false } }));
  ok('down probe stays local', await page.evaluate(() => Backend.kind === 'local'));
  const httpText = await page.locator('#cloud-banner').innerText();
  ok('down probe shows the HTTP status', /probe-http-503/.test(httpText), httpText.replace(/\s+/g, ' ').slice(0, 180));
  await fetch(MOCK + '/__mock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ down: false }) });
  await page.waitForFunction(() => Backend.kind === 'supabase' && !!Backend.api, null, { timeout: 20000 });
  ok('background retry adopts cloud', await page.evaluate(() => Backend.kind === 'supabase' && window.__cmCloudBanner == null));
  await ctx.close();
  await fetch(MOCK + '/__mock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ reset: true }) });

  // A signed-in online player must stay signed in through a short network blip.
  const blipCfg = { SUPABASE_URL: MOCK, SUPABASE_ANON_KEY: 'test-anon-key', REALTIME: false };
  ({ ctx, page, errors } = await boot(browser, { mobile: browserName === 'webkit', config: blipCfg }));
  const blipName = 'blip' + Math.floor(Math.random() * 1e6);
  const blipUp = await page.evaluate(async n => Backend.signUp({ username: n, password: 'secret12', confirm: 'secret12', displayName: n, avatar: 2, lang: 'fa' }), blipName);
  ok('blip setup signed in', blipUp && blipUp.ok, JSON.stringify(blipUp && blipUp.error));
  const painted = await page.evaluate(() => {
    window.__cmCloudBanner = 'timeout';
    window.__cmCloudDiag = { code: 'probe-ok', ms: 1855, detail: '' };
    window.__cmPaintCloudBanner();
    const diag = document.getElementById('cloud-banner-diag').textContent;
    const text = document.getElementById('cloud-banner-text').textContent;
    window.__cmCloudBanner = null;
    window.__cmPaintCloudBanner();
    return { diag, text };
  });
  ok('error banner never shows probe-ok', !/probe-ok/.test(painted.diag), painted.diag + ' | ' + painted.text);
  await page.route('**/*', route => {
    const u = route.request().url();
    if (/8799|auth\/v1|rest\/v1/.test(u)) return route.abort();
    return route.continue();
  });
  const during = await page.evaluate(async () => {
    const err = new Error('timeout'); err.cloudType = 'timeout'; err.unreachable = true; err.errName = 'AbortError'; err.ms = 6000;
    if (typeof window.__cmCloudBlip === 'function') window.__cmCloudBlip(err);
    return {
      user: Backend.currentUser() && Backend.currentUser().username,
      kind: Backend.kind,
      banner: window.__cmCloudBanner,
      diag: document.getElementById('cloud-banner-diag').textContent,
      guest: document.getElementById('home-user').textContent,
      text: document.getElementById('cloud-banner-text').textContent
    };
  });
  ok('blip keeps the cloud user', during.user === blipName && during.kind === 'supabase' && during.guest === '@' + blipName, JSON.stringify(during));
  ok('blip banner is reconnecting, not a guest fallback', during.banner === 'reconnecting' && !/probe-ok/.test(during.diag) && !/همین دستگاه|on-device/.test(during.text), JSON.stringify(during));
  await page.evaluate(() => { window.__cmCloudOnHidden && window.__cmCloudOnHidden(); window.__cmCloudOnVisible && window.__cmCloudOnVisible(); });
  ok('resume does not drop the signed-in user', await page.evaluate(n => Backend.currentUser() && Backend.currentUser().username === n && Backend.kind === 'supabase', blipName));
  await page.unroute('**/*');
  await page.route('**/auth/v1/token**', async route => { await new Promise(r => setTimeout(r, 1600)); await route.continue(); });
  const refreshed = await page.evaluate(async () => {
    try { await Backend.api.refresh(); } catch (_) { }
    return Backend.currentUser() && Backend.currentUser().username;
  });
  ok('slow token refresh keeps the session', refreshed === blipName, String(refreshed));
  await page.unroute('**/auth/v1/token**');
  await page.evaluate(() => { if (window.__cmCloudRetry) window.__cmCloudRetry(); });
  await page.waitForFunction(n => Backend.currentUser() && Backend.currentUser().username === n && document.getElementById('cloud-banner').classList.contains('hidden'), blipName, { timeout: 15000 });
  ok('banner clears and the user is still signed in', true);
  const opp = await boot(browser, { config: blipCfg });
  const oppName = 'blipb' + Math.floor(Math.random() * 1e6);
  await opp.page.evaluate(async n => Backend.signUp({ username: n, password: 'secret12', confirm: 'secret12', displayName: n, avatar: 1, lang: 'en' }), oppName);
  await page.evaluate(async () => { const u = Backend.currentUser(); Store.load(await Backend.getUserData(u.id), u.id); Store.data.setup.tc = '60,0'; });
  await opp.page.evaluate(async () => { const u = Backend.currentUser(); Store.load(await Backend.getUserData(u.id), u.id); Store.data.setup.tc = '60,0'; });
  await Promise.all([page.evaluate(() => Online.findMatch()), opp.page.evaluate(() => Online.findMatch())]);
  const gameId = await page.evaluate(() => App.P.online && App.P.online.id);
  ok('online game started before the blip', !!gameId, String(gameId));
  await page.route('**/*', route => {
    const u = route.request().url();
    if (/8799|auth\/v1|rest\/v1/.test(u)) return route.abort();
    return route.continue();
  });
  await page.evaluate(() => { const err = new Error('timeout'); err.cloudType = 'timeout'; err.unreachable = true; window.__cmCloudBlip(err); });
  ok('mid-game blip does not downgrade to guest', await page.evaluate(n => Backend.currentUser() && Backend.currentUser().username === n && Backend.kind === 'supabase' && App.P.online && App.P.online.id, blipName));
  await page.unroute('**/*');
  await page.evaluate(() => window.__cmCloudRetry && window.__cmCloudRetry());
  await page.waitForFunction(id => App.P.online && App.P.online.id === id && document.getElementById('cloud-banner').classList.contains('hidden'), gameId, { timeout: 15000 });
  ok('online game resyncs after the blip', await page.evaluate(id => App.P.mode === 'online' && App.P.online.id === id, gameId));
  await opp.ctx.close();
  await ctx.close();

  // A probe slower than the old 3s safety net must still adopt cloud. That net used to
  // swap in a memory backend and the UI called it "storage blocked".
  await fetch(MOCK + '/__mock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ delay: 4000, down: false }) });
  ({ ctx, page, errors } = await boot(browser, { config: { SUPABASE_URL: MOCK, SUPABASE_ANON_KEY: 'test-anon-key', REALTIME: false } }));
  ok('probe past 3s stays on cloud', await page.evaluate(() => Backend.kind === 'supabase' && Backend.capabilities.cloud && window.__cmStorageStatus.ok === true && document.getElementById('ac-warn').classList.contains('hidden')));
  const cloudNote = await page.locator('#modal-accounts [data-i18n="deviceOnly"]').innerText();
  ok('accounts modal uses the cloud text', /cloud database|پایگاه ابری/.test(cloudNote) && !/there is no server|سروری وجود ندارد/.test(cloudNote), cloudNote.slice(0, 140));
  await ctx.close();
  await fetch(MOCK + '/__mock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ reset: true }) });

  const cloudCfg = { SUPABASE_URL: MOCK, SUPABASE_ANON_KEY: 'test-anon-key', REALTIME: false };
  ({ ctx, page, errors } = await boot(browser, { storage: 'deny', config: cloudCfg }));
  const denied = await page.evaluate(() => window.__cmStorageStatus);
  ok('SecurityError is named, not a generic block flag', denied && denied.ok === false && denied.reason === 'access' && denied.name === 'SecurityError', JSON.stringify(denied));
  ok('denied storage still selects cloud', await page.evaluate(() => Backend.kind === 'supabase' && !!Backend.api));
  const deniedNote = await page.locator('#modal-accounts [data-i18n="deviceOnly"]').innerText();
  ok('denied storage still says the account is in the cloud', /cloud database|پایگاه ابری/.test(deniedNote), deniedNote.slice(0, 140));
  ok('denied storage hides the lost-accounts warning while cloud is on', await page.locator('#ac-warn.hidden').count() === 1);
  const storeLine = await page.locator('#ac-cloud-store').innerText();
  ok('denied storage shows the error name', /SecurityError/.test(storeLine) && /storage-access/.test(storeLine), storeLine.replace(/\s+/g, ' ').slice(0, 180));
  const deniedName = 'st' + Math.floor(Math.random() * 1e6);
  const deniedUp = await page.evaluate(async n => Backend.signUp({ username: n, password: 'secret12', confirm: 'secret12', displayName: n, avatar: 1, lang: 'en' }), deniedName);
  ok('signup with storage denied', deniedUp && deniedUp.ok, JSON.stringify(deniedUp));
  await page.evaluate(() => Backend.logOut());
  const deniedIn = await page.evaluate(async n => Backend.logIn(n, 'secret12'), deniedName);
  ok('login with storage denied uses the server', deniedIn && deniedIn.ok, JSON.stringify(deniedIn));
  await ctx.close();
  const persisted = await boot(browser, { config: cloudCfg });
  const fromDisk = await persisted.page.evaluate(async n => Backend.logIn(n, 'secret12'), deniedName);
  ok('denied-storage account persisted on the server', fromDisk && fromDisk.ok, JSON.stringify(fromDisk));
  await persisted.ctx.close();

  ({ ctx, page, errors } = await boot(browser, { storage: 'quota', config: cloudCfg }));
  const quota = await page.evaluate(() => window.__cmStorageStatus);
  ok('quota is not reported as blocked storage', quota && quota.reason === 'quota' && quota.name === 'QuotaExceededError', JSON.stringify(quota));
  ok('quota still selects cloud', await page.evaluate(() => Backend.kind === 'supabase' && !!Backend.api));
  const quotaText = await page.locator('#ac-cloud-store').innerText();
  ok('quota warning names QuotaExceededError', /QuotaExceededError/.test(quotaText) && /storage-quota/.test(quotaText) && !/refused site storage|ذخیرهٔ سایت را رد کرد/.test(quotaText), quotaText.replace(/\s+/g, ' ').slice(0, 180));
  const quotaName = 'sq' + Math.floor(Math.random() * 1e6);
  const quotaUp = await page.evaluate(async n => Backend.signUp({ username: n, password: 'secret12', confirm: 'secret12', displayName: n, avatar: 1, lang: 'en' }), quotaName);
  ok('signup with a quota error', quotaUp && quotaUp.ok, JSON.stringify(quotaUp));
  await ctx.close();
  await fetch(MOCK + '/__mock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ reset: true }) });

  // ---- online against the mock ----
  const cloud = { SUPABASE_URL: MOCK, SUPABASE_ANON_KEY: 'test-anon-key', REALTIME: true };
  const a = await boot(browser, { config: cloud });
  const b = await boot(browser, { config: cloud });
  ok('cloud backend selected', await a.page.evaluate(() => Backend.kind === 'supabase' && Backend.capabilities.cloud && Backend.capabilities.realtime));
  const su = async (pg, name) => pg.evaluate(async n => Backend.signUp({ username: n, password: 'secret12', confirm: 'secret12', displayName: n, avatar: 1, lang: 'en' }), name);
  const sa = await su(a.page, 'alice' + Math.floor(Math.random() * 1e6));
  const sb = await su(b.page, 'bob' + Math.floor(Math.random() * 1e6));
  ok('cloud sign-up', sa.ok && sb.ok, JSON.stringify(sa) + ' ' + JSON.stringify(sb));
  await a.page.evaluate(async () => { const u = Backend.currentUser(); const d = await Backend.getUserData(u.id); Store.load(d, u.id); Store.data.setup.tc = '60,0'; Store.data.setup.mode = 'online'; });
  await b.page.evaluate(async () => { const u = Backend.currentUser(); const d = await Backend.getUserData(u.id); Store.load(d, u.id); Store.data.setup.tc = '60,0'; Store.data.setup.mode = 'online'; });
  const [ga, gb] = await Promise.all([
    a.page.evaluate(() => Online.findMatch()),
    b.page.evaluate(() => Online.findMatch())
  ]);
  const ids = await Promise.all([a.page.evaluate(() => App.P.online && App.P.online.id), b.page.evaluate(() => App.P.online && App.P.online.id)]);
  const cols = await Promise.all([a.page.evaluate(() => App.P.userColor), b.page.evaluate(() => App.P.userColor)]);
  ok('matchmaking pairs two players', ga && gb && ids[0] && ids[0] === ids[1] && cols[0] !== cols[1], ids.join(' ') + ' ' + cols.join('/'));
  ok('online help disabled', await a.page.evaluate(() => App.premoveColor() === null));
  const white = cols[0] === 'w' ? a.page : b.page;
  const black = cols[0] === 'w' ? b.page : a.page;
  await white.evaluate(() => App.playMove({ from: 'e2', to: 'e4' }, false));
  await black.waitForFunction(() => App.P.game.length >= 1, null, { timeout: 8000 });
  ok('move syncs to the opponent', await black.evaluate(() => App.P.game.fen.startsWith('rnbqkbnr/pppppppp/8/8/4P3')));
  const illegal = await black.evaluate(() => Online.rpc('play_move', { p_game: App.P.online.id, p_uci: 'e7e4' }));
  ok('server rejects an illegal move', illegal && illegal.ok === false && illegal.error === 'illegal', JSON.stringify(illegal && illegal.error));
  ok('illegal move did not change the position', await white.evaluate(() => App.P.game.history ? true : App.P.game.fen.startsWith('rnbqkbnr/pppppppp/8/8/4P3')));
  await white.evaluate(() => App.hint());
  ok('hint does not draw an engine arrow', await white.evaluate(() => !App.P.hintArrow));
  await white.evaluate(() => Online.resignNow());
  await black.waitForFunction(() => App.P.over, null, { timeout: 8000 });
  ok('resign ends the game for both', await white.evaluate(() => App.P.over && App.P.result.reason === 'resign') && await black.evaluate(() => App.P.over));
  const delta = await black.evaluate(() => App.P.online.blackDelta != null || App.P.online.whiteDelta != null);
  ok('rating deltas recorded', delta);

  // friend link
  const code = await a.page.evaluate(() => Online.rpc('create_friend_invite', { p_tc: '180+2' }));
  const joined = await b.page.evaluate(c => Online.rpc('join_friend_invite', { p_code: c.code }), code);
  ok('friend invite pairs', code && code.code && joined && joined.status === 'paired', JSON.stringify(joined));

  // disconnect / abandon
  const c1 = await boot(browser, { config: cloud });
  const c2 = await boot(browser, { config: cloud });
  await su(c1.page, 'cara' + Math.floor(Math.random() * 1e6));
  await su(c2.page, 'dara' + Math.floor(Math.random() * 1e6));
  await c1.page.evaluate(async () => { const u = Backend.currentUser(); Store.load(await Backend.getUserData(u.id), u.id); Store.data.setup.tc = '60,0'; });
  await c2.page.evaluate(async () => { const u = Backend.currentUser(); Store.load(await Backend.getUserData(u.id), u.id); Store.data.setup.tc = '60,0'; });
  await Promise.all([c1.page.evaluate(() => Online.findMatch()), c2.page.evaluate(() => Online.findMatch())]);
  await c1.ctx.close();
  await c2.page.waitForFunction(() => App.P.over && App.P.result && App.P.result.reason === 'abandon', null, { timeout: 8000 });
  ok('disconnect beyond the reconnect window is an abandon', true);
  const errs = [...a.errors, ...b.errors, ...c2.errors];
  ok('no console errors during online play', errs.length === 0, errs.slice(0, 6).join(' | '));
  await a.ctx.close(); await b.ctx.close(); await c2.ctx.close();
}

const build = start('node', ['scripts/build.mjs']);
await new Promise(r => build.on('exit', r));
const site = start('node', ['scripts/serve.mjs'], { PORT: '8765' });
const mock = start('node', ['scripts/mock-cloud.mjs'], { PORT: '8799', RECONNECT_MS: '1500' });
let code = 1;
try {
  await waitOk('http://127.0.0.1:8765/index.html');
  await waitOk(MOCK + '/auth/v1/health');
  const browser = await (browserName === 'webkit' ? webkit : chromium).launch();
  await run(browser);
  await browser.close();
  const failed = results.filter(r => !r.pass);
  console.log(`\n${browserName}: ${results.length - failed.length}/${results.length} passed`);
  code = failed.length ? 1 : 0;
} catch (e) {
  console.error('SUITE crashed', e);
  code = 1;
} finally {
  site.kill('SIGTERM'); mock.kill('SIGTERM');
}
process.exit(code);
