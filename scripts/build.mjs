/* Concatenate the app sources into js/bundle.js and refresh index.html.
   09_app.js, 10_app2.js and 10b_accounts_ui.js are one object split across files.
   Run this before serving or deploying. */
import { execSync } from 'child_process';
import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
function assetVersion() {
  if (process.env.GITHUB_SHA) return String(process.env.GITHUB_SHA).slice(0, 12);
  try { return execSync('git rev-parse --short=12 HEAD', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (_) { return 'dev'; }
}
const assetV = assetVersion();
const files = [
  '01_config.js', '02_i18n.js', '03_store_sound.js', '03b_accounts.js', '03c_backend.js', '03d_cloud.js', '03e_glicko.js',
  '04_rules.js', '05_board.js', '06_engine.js', '07_clock.js', '08_review.js',
  '09_app.js', '10_app2.js', '10b_accounts_ui.js', '11_selftest.js', '14_online.js', '15_social.js', '12_boot.js'
];
const src = files.map(f => `/* ---- ${f} ---- */\n` + readFileSync(join(root, 'js', f), 'utf8').replace(/\s*$/, '\n')).join('\n');
writeFileSync(join(root, 'js', 'bundle.js'), src);
const guard = readFileSync(join(root, 'js', '00_bootguard.js'), 'utf8');
const body = readFileSync(join(root, 'body.html'), 'utf8');
const tags = ['config.js', 'vendor/chess/chess.js', 'data/pieces_data.js', 'data/openings_data.js', 'data/puzzles_data.js', 'js/bundle.js']
  .map(s => `<script src="${s}?v=${assetV}"></script>`).join('\n');
const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<script>
${guard}
</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#312e2b">
<meta name="description" content="ChessMaster Pro — play vs AI, pass and play, online matches, puzzles and game review.">
<title>ChessMaster Pro | شطرنج حرفه‌ای</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='5' fill='%2381b64c'/%3E%3Cpath fill='%23fff' d='M9 3h6l-1 2h2l-1.5 4.5c1.6 1 2.5 2.6 2.5 4.5v1H7v-1c0-1.9.9-3.5 2.5-4.5L8 5h2L9 3zm-3 13h12l1 3H5l1-3z'/%3E%3C/svg%3E">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&family=Vazirmatn:wght@400;600;700;800;900&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<link rel="stylesheet" href="css/app.css?v=${assetV}">
</head>
<body>
${body}
${tags}
</body>
</html>
`;
writeFileSync(join(root, 'index.html'), html);
console.log('js/bundle.js', Buffer.byteLength(src), 'index.html', Buffer.byteLength(html));
