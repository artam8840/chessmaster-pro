/* Optional single-file preview. The Pages site does not need it.
   Inlines CSS, chess.js, data, and the app bundle, minified so file previews that
   stop at 512 KiB still receive a complete file. Stockfish wasm is NOT inlined:
   place vendor/stockfish next to the file, or the page uses the CDN and then the built-in engine. */
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import * as esbuild from 'esbuild';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const guard = readFileSync(join(root, 'js/00_bootguard.js'), 'utf8');
const body = readFileSync(join(root, 'body.html'), 'utf8');
const chessSrc = readFileSync(join(root, 'vendor/chess/chess.js'), 'utf8');
const chessHdr = chessSrc.slice(0, chessSrc.indexOf('*/') + 2);
const css = (await esbuild.transform(readFileSync(join(root, 'css/app.css'), 'utf8'), { loader: 'css', minify: true })).code;
const data = ['pieces_data.js', 'openings_data.js', 'puzzles_data.js'].map(f => readFileSync(join(root, 'data', f), 'utf8')).join('\n');
const js = (await esbuild.transform(
  readFileSync(join(root, 'config.js'), 'utf8') + '\n' + chessSrc + '\n' + data + '\n' + readFileSync(join(root, 'js/bundle.js'), 'utf8'),
  { loader: 'js', minifyWhitespace: true, minifySyntax: true, minifyIdentifiers: false, legalComments: 'none' }
)).code;
const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<script>
${guard}
</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>ChessMaster Pro</title>
<style>${css}</style>
</head>
<body>
${body}
<script>
${chessHdr}
${js}
</script>
</body>
</html>
`;
const size = Buffer.byteLength(html);
const limit = 512 * 1024 - 8 * 1024;
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/chessmaster.html'), html);
console.log('dist/chessmaster.html', size, 'bytes; limit', limit);
if (size >= limit) {
  console.error('single-file build is over the 496 KiB preview margin');
  process.exit(1);
}
