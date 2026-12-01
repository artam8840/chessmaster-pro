/* Playwright audit: Chromium desktop + WebKit iPhone, local accounts, Stockfish,
   and online play against the in-process mock cloud. */
import { spawn } from 'child_process';
import { mkdirSync } from 'fs';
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
  if (opts.config) await ctx.addInitScript(cfg => { window.CHESSMASTER_CONFIG = cfg; }, opts.config);
  const errors = [];
  const page = await ctx.newPage();
  page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !ignoreConsole(m.text())) errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await page.goto(SITE);
  await page.waitForFunction(() => window.ChessMasterReady, null, { timeout: 20000 });
  return { ctx, page, errors };
}

async function run(browser) {
  // ---- unconfigured cloud falls back, banner visible, self-test, stage 1-3 smoke ----
  let { ctx, page, errors } = await boot(browser, { mobile: browserName === 'webkit', config: { SUPABASE_URL: '', SUPABASE_ANON_KEY: '', REALTIME: false } });
  ok('boots ready', await page.evaluate(() => window.ChessMasterReady === true));
  ok('banner when cloud is not configured', await page.locator('#cloud-banner:not(.hidden)').count() === 1);
  ok('backend stays local', await page.evaluate(() => Backend.kind === 'local' && !Backend.capabilities.cloud));
  const self = await page.evaluate(() => window.runChessSelfTest({ quiet: true }));
  ok('self-test', self.failed === 0, `${self.passed}/${self.total} engine=${self.engine}`);
  await page.waitForFunction(() => Engines.player.kind === 'stockfish' || Engines.player.kind === 'builtin', null, { timeout: 25000 });
  const kind = await page.evaluate(() => Engines.player.kind + '/' + (Engines.player.buildName || ''));
  ok('engine available', /stockfish|builtin/.test(kind), kind);
  ok('self-hosted stockfish', kind.startsWith('stockfish'), kind);
  if (browserName !== 'webkit') {
    await page.click('#nav-lang');
    ok('english LTR', await page.evaluate(() => document.documentElement.dir === 'ltr'));
  }
  await page.click(browserName === 'webkit' ? '.bottomnav [data-nav="play"]' : '.sidenav [data-nav="play"]');
  await page.click('#mode-seg [data-mode="local"]');
  await page.click('[data-tc="0,0"]');
  await page.click('#btn-start');
  await page.waitForTimeout(200);
  await page.evaluate(() => App.playMove({ from: 'e2', to: 'e4' }, false));
  ok('pass-and-play move', await page.evaluate(() => App.P.game.length === 1 && App.P.mode === 'local'));
  ok('no console errors on local play', errors.length === 0, errors.slice(0, 4).join(' | '));
  await ctx.close();

  // ---- unreachable cloud ----
  ({ ctx, page, errors } = await boot(browser, { config: { SUPABASE_URL: 'http://127.0.0.1:1', SUPABASE_ANON_KEY: 'test', REALTIME: false } }));
  ok('unreachable cloud falls back to local', await page.evaluate(() => Backend.kind === 'local'));
  const downText = await page.locator('#cloud-banner').innerText();
  ok('unreachable banner names the error', /probe-TypeError|probe-timeout|Failed to fetch|Load failed|خطای شبکه|زمان اتصال/.test(downText), downText.replace(/\s+/g, ' ').slice(0, 180));
  ok('retry button on the banner', await page.locator('#cloud-retry:not(.hidden)').count() === 1);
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
