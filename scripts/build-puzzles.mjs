/* Download the Lichess puzzle database (CC0) and write ~20k compact puzzles.
   The raw CSV is not committed. Needs `zstd` on PATH, or Python 3 with the `zstandard` package.
   Source: https://database.lichess.org/lichess_db_puzzle.csv.zst
   Run: node scripts/build-puzzles.mjs
*/
import { spawn, spawnSync } from 'child_process';
import { mkdirSync, writeFileSync } from 'fs';
import { createRequire } from 'module';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { createInterface } from 'readline';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'data', 'puzzles');
const URL = process.env.PUZZLE_URL || 'https://database.lichess.org/lichess_db_puzzle.csv.zst';
const TARGET = 20000;
const Chess = createRequire(import.meta.url)('../vendor/chess/chess.js').Chess;

const THEMES = [
  ['mate1', 'mateIn1'],
  ['mate2', 'mateIn2'],
  ['mate3', 'mateIn3'],
  ['fork', 'fork'],
  ['pin', 'pin'],
  ['skewer', 'skewer'],
  ['discovered', 'discoveredAttack'],
  ['hanging', 'hangingPiece'],
  ['endgame', 'endgame'],
  ['sacrifice', 'sacrifice']
];
const LICHESS = Object.fromEntries(THEMES.map(([id, name]) => [name, id]));
const BANDS = [];
for (let r = 600; r <= 2600; r += 200) BANDS.push(r);
const PER_CELL = 280;

function bandOf(rating) {
  if (rating < 600 || rating > 2800) return -1;
  const b = Math.floor(rating / 200) * 200;
  return Math.min(2600, Math.max(600, b));
}
function maskOf(themeSet) {
  let m = 0;
  THEMES.forEach(([id], i) => { if (themeSet.has(id)) m |= 1 << i; });
  return m;
}
function primary(themeSet) {
  for (const [id] of THEMES) if (themeSet.has(id)) return id;
  return null;
}
function scoreOf(pop, plays, rd) {
  return pop + Math.log10(plays + 1) * 12 - rd * 0.2;
}
function parseUci(u) {
  if (!u || u.length < 4) return null;
  return { from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] };
}
function legalPuzzle(fen, moves, mateLen) {
  let c;
  try { c = new Chess(fen); } catch (_) { return false; }
  for (const u of moves) {
    const mv = parseUci(u);
    if (!mv || !c.move(mv)) return false;
  }
  if (mateLen) {
    if (moves.length !== mateLen * 2) return false;
    if (!c.in_checkmate()) return false;
  }
  return true;
}

function keep(bucket, puzzle) {
  const list = bucket[puzzle.primary] || (bucket[puzzle.primary] = []);
  if (list.length < PER_CELL) {
    list.push(puzzle);
    if (list.length === PER_CELL) list.sort((a, b) => a.score - b.score);
    return;
  }
  if (puzzle.score <= list[0].score) return;
  list[0] = puzzle;
  list.sort((a, b) => a.score - b.score);
}

function fill(bucket, picked, target) {
  if (picked.length >= target) return picked;
  const seen = new Set(picked.map(p => p.id));
  const rest = [];
  for (const id of Object.keys(bucket)) for (const p of bucket[id]) if (!seen.has(p.id)) rest.push(p);
  rest.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));
  for (const p of rest) {
    if (picked.length >= target) break;
    picked.push(p);
  }
  return picked;
}
function takeBalanced(bucket, target) {
  const cursors = {};
  const out = [];
  const seen = new Set();
  let guard = 0;
  while (out.length < target && guard < target * 5) {
    guard++;
    let added = false;
    for (const [id] of THEMES) {
      const arr = bucket[id];
      if (!arr) continue;
      let i = cursors[id] || 0;
      while (i < arr.length && seen.has(arr[i].id)) i++;
      cursors[id] = i + 1;
      if (i < arr.length) {
        seen.add(arr[i].id);
        out.push(arr[i]);
        added = true;
        if (out.length >= target) break;
      }
    }
    if (!added) break;
  }
  return out;
}

function hasCmd(cmd) {
  const r = spawnSync(cmd, ['--version'], { stdio: 'ignore' });
  return r.status === 0;
}
function openCsv() {
  const curl = spawn('curl', ['-fsSL', URL], { stdio: ['ignore', 'pipe', 'inherit'] });
  const dec = hasCmd('zstd')
    ? spawn('zstd', ['-dc'], { stdio: ['pipe', 'pipe', 'inherit'] })
    : spawn('python3', ['-c', 'import sys,zstandard\nr=zstandard.ZstdDecompressor().stream_reader(sys.stdin.buffer)\nwhile True:\n c=r.read(1<<20)\n if not c: break\n sys.stdout.buffer.write(c)\n'], { stdio: ['pipe', 'pipe', 'inherit'] });
  curl.stdout.pipe(dec.stdin);
  curl.on('error', e => { console.error(e); process.exit(1); });
  dec.on('error', e => { console.error(e); process.exit(1); });
  return { curl, zstd: dec, lines: createInterface({ input: dec.stdout }) };
}

const buckets = new Map();
for (const b of BANDS) buckets.set(b, {});
let scanned = 0, kept = 0;
const { curl, zstd, lines } = openCsv();
console.log('streaming', URL);
for await (const line of lines) {
  scanned++;
  if (scanned === 1 && line.startsWith('PuzzleId')) continue;
  if (scanned % 500000 === 0) console.log('scanned', scanned, 'kept', kept);
  const p = line.split(',');
  if (p.length < 8) continue;
  const rating = +p[3], rd = +p[4], pop = +p[5], plays = +p[6];
  if (!(rating >= 600 && rating <= 2800)) continue;
  if (!(rd <= 90 && rd > 0)) continue;
  if (!(pop >= 75)) continue;
  if (!(plays >= 400)) continue;
  const names = p[7].split(' ');
  const themeSet = new Set();
  for (const n of names) { const id = LICHESS[n]; if (id) themeSet.add(id); }
  const prim = primary(themeSet);
  if (!prim) continue;
  const moves = p[2].trim().split(' ');
  if (moves.length < 2 || moves.some(m => !/^[a-h][1-8][a-h][1-8][nbrq]?$/.test(m))) continue;
  const band = bandOf(rating);
  if (band < 0) continue;
  const mate = themeSet.has('mate1') ? 1 : themeSet.has('mate2') ? 2 : themeSet.has('mate3') ? 3 : 0;
  if (mate && moves.length !== mate * 2) continue;
  keep(buckets.get(band), {
    id: p[0], fen: p[1], moves: moves.join(' '), rating, mask: maskOf(themeSet), primary: prim,
    score: scoreOf(pop, plays, rd), mate
  });
  kept++;
}
await new Promise(r => zstd.on('close', r));
curl.kill('SIGTERM');
console.log('scanned', scanned, 'candidates', kept);

const perBand = Math.round(TARGET / BANDS.length);
const chosen = [];
const bandCounts = {};
const themeCounts = {};
for (const b of BANDS) {
  const raw = buckets.get(b);
  for (const id of Object.keys(raw)) raw[id].sort((a, c) => c.score - a.score || (a.id < c.id ? -1 : 1));
  const picked = fill(raw, takeBalanced(raw, perBand), perBand);
  const good = [];
  for (const puzzle of picked) {
    const list = puzzle.moves.split(' ');
    if (!legalPuzzle(puzzle.fen, list, puzzle.mate)) continue;
    good.push(puzzle);
  }
  bandCounts[b] = good.length;
  for (const puzzle of good) themeCounts[puzzle.primary] = (themeCounts[puzzle.primary] || 0) + 1;
  chosen.push(...good);
  console.log('band', b, good.length);
}
chosen.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
chosen.forEach((p, i) => { p.n = i; });

mkdirSync(outDir, { recursive: true });
const bands = [];
for (const b of BANDS) {
  const rows = chosen.filter(p => bandOf(p.rating) === b)
    .sort((a, c) => a.rating - c.rating || (a.id < c.id ? -1 : 1))
    .map(p => [p.id, p.fen, p.moves, p.rating, p.mask, p.n]);
  const file = 'r' + b + '.json';
  const body = JSON.stringify({ band: 'r' + b, min: b, max: b === 2600 ? 2800 : b + 199, puzzles: rows });
  writeFileSync(join(outDir, file), body);
  bands.push({ id: 'r' + b, min: b, max: b === 2600 ? 2800 : b + 199, count: rows.length, file });
}
const index = {
  v: 1,
  source: 'https://database.lichess.org/#puzzles',
  license: 'CC0',
  total: chosen.length,
  themes: THEMES.map(([id]) => id),
  bands
};
writeFileSync(join(outDir, 'index.json'), JSON.stringify(index));
const summary = { total: chosen.length, bands: bandCounts, themes: themeCounts, scanned };
writeFileSync(join(outDir, 'summary.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
if (chosen.length < 15000) {
  console.error('too few puzzles:', chosen.length);
  process.exit(1);
}
